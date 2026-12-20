package com.ecocompra.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;

@CapacitorPlugin(name = "EcoRetail")
public class EcoRetailPlugin extends Plugin {
    private static final int MAX_BODY_BYTES = 4 * 1024 * 1024;
    private static final Set<String> ALLOWED_HOSTS = new HashSet<>(Arrays.asList(
        "www.promart.pe",
        "www.plazavea.com.pe",
        "www.oechsle.pe",
        "www.coolbox.pe",
        "www.metro.pe",
        "www.wong.pe",
        "api.mercadolibre.com",
        "www.wikidata.org",
        "query.wikidata.org",
        "world.openfoodfacts.org",
        "world.openbeautyfacts.org",
        "world.openpetfoodfacts.org",
        "world.openproductsfacts.org",
        "commons.wikimedia.org",
        "es.wikipedia.org",
        "en.wikipedia.org",
        "upload.wikimedia.org",
        "thumb.wikimedia.org"
    ));

    @PluginMethod
    public void fetch(PluginCall call) {
        final String rawUrl = call.getString("url", "");
        final String method = call.getString("method", "GET").toUpperCase(Locale.ROOT);
        JSObject requestHeaders = call.getObject("headers");
        final JSObject suppliedHeaders = requestHeaders == null ? new JSObject() : requestHeaders;

        if (!"GET".equals(method)) {
            call.reject("EcoCompra solo permite consultas públicas GET.");
            return;
        }

        final URL target;
        try {
            target = new URL(rawUrl);
            validateUrl(target);
        } catch (Exception error) {
            call.reject("La fuente no está permitida: " + error.getMessage());
            return;
        }

        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection) target.openConnection();
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(12000);
                connection.setReadTimeout(18000);
                connection.setInstanceFollowRedirects(true);
                connection.setUseCaches(false);
                connection.setRequestProperty("Accept", "application/json, application/ld+json;q=0.9, text/plain;q=0.8, */*;q=0.5");
                connection.setRequestProperty("Accept-Language", "es-PE,es;q=0.9,en;q=0.7");
                connection.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 EcoCompra/0.22");

                Iterator<String> keys = suppliedHeaders.keys();
                while (keys.hasNext()) {
                    String key = keys.next();
                    String value = suppliedHeaders.optString(key, "");
                    String normalized = key.toLowerCase(Locale.ROOT);
                    if (value.isEmpty() || normalized.equals("host") || normalized.equals("connection") ||
                        normalized.equals("content-length") || normalized.equals("user-agent")) continue;
                    if (normalized.equals("accept") || normalized.equals("x-user-agent") ||
                        normalized.equals("accept-language") || normalized.equals("if-none-match")) {
                        connection.setRequestProperty(key, value);
                    }
                }

                int status = connection.getResponseCode();
                URL finalUrl = connection.getURL();
                validateUrl(finalUrl);

                InputStream stream = status >= 400 ? connection.getErrorStream() : connection.getInputStream();
                byte[] bytes = stream == null ? new byte[0] : readLimited(stream);
                if (stream != null) stream.close();

                JSObject responseHeaders = new JSObject();
                copyHeader(connection, responseHeaders, "Content-Type", "content-type");
                copyHeader(connection, responseHeaders, "Retry-After", "retry-after");
                copyHeader(connection, responseHeaders, "Cache-Control", "cache-control");
                copyHeader(connection, responseHeaders, "ETag", "etag");
                copyHeader(connection, responseHeaders, "Last-Modified", "last-modified");
                copyHeader(connection, responseHeaders, "Date", "date");

                JSObject response = new JSObject();
                response.put("status", status);
                response.put("headers", responseHeaders);
                response.put("body", new String(bytes, StandardCharsets.UTF_8));
                call.resolve(response);
            } catch (Exception error) {
                call.reject("No se pudo consultar la fuente en internet: " + error.getMessage());
            } finally {
                if (connection != null) connection.disconnect();
            }
        }, "EcoCompra-Live-Internet").start();
    }

    private static void validateUrl(URL url) throws Exception {
        if (!"https".equalsIgnoreCase(url.getProtocol()) || url.getUserInfo() != null) {
            throw new Exception("se requiere una URL HTTPS válida");
        }
        String host = url.getHost().toLowerCase(Locale.ROOT);
        if (!ALLOWED_HOSTS.contains(host)) {
            throw new Exception("dominio fuera de la lista de fuentes públicas: " + host);
        }
    }

    private static byte[] readLimited(InputStream input) throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int total = 0;
        int count;
        while ((count = input.read(buffer)) != -1) {
            total += count;
            if (total > MAX_BODY_BYTES) throw new Exception("la respuesta supera el límite de 4 MB");
            output.write(buffer, 0, count);
        }
        return output.toByteArray();
    }

    private static void copyHeader(HttpURLConnection connection, JSObject target, String source, String key) {
        String value = connection.getHeaderField(source);
        if (value != null && !value.isEmpty()) target.put(key, value);
    }
}
