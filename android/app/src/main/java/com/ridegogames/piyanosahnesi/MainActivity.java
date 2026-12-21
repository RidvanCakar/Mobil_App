package com.ridegogames.piyanosahnesi;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Geliştirme sürümünde WebView önbelleğini temizle: yeni derleme her açılışta yüklensin.
        // (Kayıtlı ilerleme localStorage'da durur, etkilenmez.)
        if (BuildConfig.DEBUG && getBridge() != null) {
            getBridge().getWebView().clearCache(true);
        }
    }
}
