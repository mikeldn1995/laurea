#!/usr/bin/env python3
"""Local synthetic end-to-end smoke test of the built practice app."""
from html.parser import HTMLParser
from http.cookiejar import CookieJar
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
from urllib.request import build_opener, HTTPCookieProcessor, Request
from uuid import uuid4
import os, secrets, signal, socket, subprocess, time

class Forms(HTMLParser):
    def __init__(self):
        super().__init__()
        self.form = None
        self.forms = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'form':
            self.form = ({}, [])
        if tag == 'input' and self.form and a.get('type') == 'hidden':
            self.form[0][a['name']] = a.get('value', '')
    def handle_data(self, data):
        if self.form:
            self.form[1].append(data)
    def handle_endtag(self, tag):
        if tag == 'form' and self.form:
            self.forms.append(self.form)
            self.form = None

def route(opener, url):
    with opener.open(url, timeout=8) as r:
        return r.status, r.url, r.read().decode()

def submit(opener, url, html, button, **fields):
    parser = Forms()
    parser.feed(html)
    matches = [hidden for hidden, labels in parser.forms if button.strip() in [x.strip() for x in labels]]
    assert len(matches) == 1, (button, len(matches))
    body = b''
    boundary = uuid4().hex
    for k,v in matches[0].items() | fields.items():
        body += f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body += f'--{boundary}--\r\n'.encode()
    o = urlparse(url)
    req = Request(url,data=body,headers={'Origin':f'{o.scheme}://{o.netloc}','Content-Type':f'multipart/form-data; boundary={boundary}'})
    return route(opener, req)

def stop(proc):
    if proc.poll() is None:
        os.killpg(proc.pid, signal.SIGTERM)
        proc.wait(timeout=10)

def main():
    with TemporaryDirectory(prefix='acme-mongodb-smoke-') as tmp:
        with socket.socket() as s:
            s.bind(('127.0.0.1',0)); port=s.getsockname()[1]
        base=f'http://127.0.0.1:{port}'
        password=secrets.token_urlsafe(20)
        env=dict(os.environ,ACME_DEMO_PASSWORD=password,NEXT_TELEMETRY_DISABLED='1')
        uri = urlparse(env.get('MONGODB_URI',''))
        assert uri.scheme == 'mongodb' and uri.hostname == '127.0.0.1' and env.get('MONGODB_DB') == 'laurea_acme_test', 'Use a fresh local MongoDB fixture with MONGODB_DB=laurea_acme_test'
        env.pop('ACME_SECURE_COOKIE',None)
        anonymous=build_opener()
        cookiejar=CookieJar()
        session=build_opener(HTTPCookieProcessor(cookiejar))
        def start(log):
            proc=subprocess.Popen(['./node_modules/.bin/next','start','--hostname','127.0.0.1','--port',str(port)],stdout=log,stderr=subprocess.STDOUT,start_new_session=True,env=env)
            for _ in range(35):
                if proc.poll() is not None: break
                try:
                    status,_,html=route(anonymous,base+'/')
                    assert status==200 and 'ACME Financial Dashboard' in html
                    return proc
                except (OSError,TimeoutError): time.sleep(.3)
            stop(proc)
            raise RuntimeError('App failed to start')
        with (Path(tmp)/'acme-smoke.log').open('w') as log:
            proc=start(log)
            try:
                for endpoint in ('/dashboard','/dashboard/invoices'):
                    _,url,html=route(anonymous,base+endpoint)
                    assert url.endswith('/login') and 'Demo sign-in' in html
                _,_,html=route(session,base+'/login')
                _,url,html=submit(session,base+'/login',html,'Sign in',password='wrong-password')
                assert url.endswith('/login?result=invalid') and 'Could not sign in' in html
                _,url,html=submit(session,base+'/login',html,'Sign in',password=password)
                assert url.endswith('/dashboard') and 'Dashboard overview' in html
                assert any(c.name.endswith('session') and c._rest.get('HttpOnly') is None and 'HttpOnly' in c._rest for c in cookiejar)
                _,_,html=route(session,base+'/dashboard/invoices')
                _,url,html=submit(session,base+'/dashboard/invoices',html,'Create invoice',customer='Test Customer',amount='-1',status='pending')
                assert url.endswith('result=invalid') and 'Test Customer' not in html
                _,url,html=submit(session,base+'/dashboard/invoices',html,'Create invoice',customer='Test Customer',amount='42.50',status='pending')
                assert url.endswith('result=created') and 'Test Customer' in html and '42.50' in html
                stop(proc)
                proc=start(log)
                _,_,html=route(session,base+'/dashboard/invoices')
                assert 'Test Customer' in html and '42.50' in html
                _,url,html=submit(session,base+'/dashboard/invoices',html,'Save changes',customer='Updated Test Customer',amount='50.00',status='paid')
                assert url.endswith('result=updated') and 'Updated Test Customer' in html and '50.00' in html
                _,_,html=route(session,base+'/dashboard')
                assert '£50.00' in html and 'Total paid' in html
                _,_,html=route(session,base+'/dashboard/invoices')
                _,url,html=submit(session,base+'/dashboard/invoices',html,'Delete invoice')
                assert url.endswith('result=deleted') and 'Updated Test Customer' not in html
                _,_,html=route(session,base+'/dashboard/invoices')
                assert 'No invoices yet.' in html
                _,url,html=submit(session,base+'/dashboard/invoices',html,'Sign out')
                assert url.endswith('/login')
                _,url,_=route(session,base+'/dashboard')
                assert url.endswith('/login')
                print('PASS: home, protected routes, sign-in rejection/success, server-side validation, invoice persistence over restart, edit, totals, delete and sign-out.')
            finally:
                stop(proc)
if __name__=='__main__':main()
