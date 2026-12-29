"""Launch companion and default browser on loopback. Ctrl+C closes companion."""
import threading,webbrowser
import server,jobs
if __name__=='__main__':
    server.init()
    with server.ThreadingHTTPServer(('127.0.0.1',server.PORT),server.Handler) as http:
        jobs.start(server.conn,lambda p:server.model_operation('reason',{'prompt':p})['answer'])
        url=f'http://127.0.0.1:{server.PORT}/'
        print('Nox desktop launcher:',url,'(Ctrl+C to stop)')
        threading.Timer(.5,lambda:webbrowser.open(url)).start()
        try:http.serve_forever()
        except KeyboardInterrupt:pass
