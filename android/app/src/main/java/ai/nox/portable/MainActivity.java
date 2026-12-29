package ai.nox.portable;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
/** Thin HTTPS viewer only. No native JS bridge, camera/mic or background execution. */
public class MainActivity extends Activity {
 private static final String SITE="https://nox.aayush150706.chatgpt.site/";
 private WebView view;
 private boolean allowed(Uri u){return "https".equals(u.getScheme()) && "nox.aayush150706.chatgpt.site".equals(u.getHost()) && (u.getPort()==-1||u.getPort()==443) && u.getUserInfo()==null;}
 @Override public void onCreate(Bundle b){super.onCreate(b);view=new WebView(this);setContentView(view);
  WebSettings s=view.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSafeBrowsingEnabled(true);
  view.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){Uri u=r.getUrl();if(allowed(u))return false;if(r.isForMainFrame()&&"https".equals(u.getScheme())){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){Toast.makeText(MainActivity.this,"Open in browser",Toast.LENGTH_SHORT).show();}}return true;}});
  view.setWebChromeClient(new WebChromeClient(){@Override public void onPermissionRequest(PermissionRequest r){r.deny();}});
  view.loadUrl(SITE);
 }
 @Override public void onBackPressed(){if(view.canGoBack())view.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(view!=null){view.stopLoading();view.destroy();}super.onDestroy();}
}
