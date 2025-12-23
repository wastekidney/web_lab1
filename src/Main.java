import com.fastcgi.FCGIInterface;

import java.io.*;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;

import java.math.BigDecimal;
import java.math.MathContext;
import java.util.Locale;
import java.util.concurrent.CopyOnWriteArrayList;

public class Main {
    private static final CopyOnWriteArrayList<Result> history = new CopyOnWriteArrayList<>();

    static class Result {
        boolean hit;
        BigDecimal x;
        BigDecimal y;
        BigDecimal r;
        String time;
        double workTime;

        public Result(boolean hit, BigDecimal x, BigDecimal y, BigDecimal r, String time, double workTime) {
            this.hit = hit;
            this.x = x;
            this.y = y;
            this.r = r;
            this.time = time;
            this.workTime = workTime;
        }
    }

    public static void main(String[] args) {
        FCGIInterface fcgi = new FCGIInterface();
        Check checker = new Check();
        Validation validator = new Validation();

        while (fcgi.FCGIaccept() >= 0) {
            long startTime = System.nanoTime();

            try {
                if (FCGIInterface.request == null) {
                    respond400("request is null");
                    continue;
                }

                String method = FCGIInterface.request.params.getProperty("REQUEST_METHOD", "");
                String queryString = FCGIInterface.request.params.getProperty("QUERY_STRING", "");

                if ("GET".equalsIgnoreCase(method)) {
                    if (queryString.contains("x=") && queryString.contains("y=") && queryString.contains("r=")) {
                        LinkedHashMap<String, String> values = parseBody(queryString);

                        if (!values.containsKey("x") || !values.containsKey("y") || !values.containsKey("r")) {
                            respond400("Missing x/y/r parameters");
                            continue;
                        }

                        BigDecimal x;
                        BigDecimal y;
                        BigDecimal r;
                        try {
                            String xStr = values.get("x").replace(",", ".");
                            String yStr = values.get("y").replace(",", ".");
                            String rStr = values.get("r").replace(",", ".").trim();

                            x = new BigDecimal(xStr, MathContext.DECIMAL128);
                            y = new BigDecimal(yStr, MathContext.DECIMAL128);
                            r = new BigDecimal(rStr, MathContext.DECIMAL128);
                        } catch (Exception e) {
                            respond400("Incorrect data format");
                            continue;
                        }

                        if (!validator.validate(x, y, r)) {
                            respond400("Data validation error");
                            continue;
                        }

                        boolean hit = checker.getAnswer(x, y, r);

                        Result result = new Result(
                                hit,
                                x,
                                y,
                                r,
                                LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss")),
                                (double) (System.nanoTime() - startTime) / 1000000
                        );

                        history.add(result);
                        String content = buildJsonResponse(history);
                        writeResponse(content);

                    } else {
                        // GET без параметров, возвращаем всю историю
                        String content = buildJsonResponse(history);
                        writeResponse(content);
                    }

                } else if ("DELETE".equalsIgnoreCase(method)) {
                    history.clear();
                    String content = buildJsonResponse(history);
                    writeResponse(content);
                } else {
                    respond405();
                }

            } catch (Exception e) {
                System.err.println("Error processing request: " + e.getMessage());
                e.printStackTrace();
                respond500("Internal server error: " + e.getMessage());
            }
        }
    }

    private static String buildJsonResponse(CopyOnWriteArrayList<Result> history) {
        if (history.isEmpty()) {
            return "[]";
        }

        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < history.size(); i++) {
            Result res = history.get(i);
            if (i > 0) sb.append(",");

            String xStr = res.x.stripTrailingZeros().toPlainString();
            String yStr = res.y.stripTrailingZeros().toPlainString();
            String rStr = res.r.stripTrailingZeros().toPlainString();

            sb.append("{");
            sb.append("\"result\":").append(res.hit).append(",");
            sb.append("\"x\":\"").append(escapeJson(xStr)).append("\",");
            sb.append("\"y\":\"").append(escapeJson(yStr)).append("\",");
            sb.append("\"r\":\"").append(escapeJson(rStr)).append("\",");
            sb.append("\"time\":\"").append(escapeJson(res.time)).append("\",");
            sb.append("\"workTime\":").append(String.format(Locale.US, "%.6f", res.workTime));
            sb.append("}");
        }
        sb.append("]");
        return sb.toString();
    }

    private static LinkedHashMap<String, String> parseBody(String body) {
        LinkedHashMap<String, String> map = new LinkedHashMap<>();
        for (String p : body.split("&")) {
            String[] kv = p.split("=", 2);
            if (kv.length == 2) {
                String k = URLDecoder.decode(kv[0], StandardCharsets.UTF_8);
                String v = URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
                map.put(k, v);
            }
        }
        return map;
    }

    private static void respond405() {
        writeJson("Status: 405 Method Not Allowed",
                "{\"error\":\"Method not allowed.\"}");
    }

    private static void respond400(String msg) {
        writeJson("Status: 400 Bad Request",
                "{\"error\":\"" + escapeJson(msg) + "\"}");
    }

    private static void respond500(String msg) {
        writeJson("Status: 500 Internal Server Error",
                "{\"error\":\"" + escapeJson(msg) + "\"}");
    }

    private static void writeResponse(String content) {
        writeJson("Status: 200 OK", content);
    }

    private static void writeJson(String statusLine, String json) {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        System.out.println(statusLine);
        System.out.println("Content-Type: application/json; charset=utf-8");
        System.out.println("Access-Control-Allow-Origin: *");
        System.out.println("Access-Control-Allow-Methods: GET, DELETE, OPTIONS");
        System.out.println("Access-Control-Allow-Headers: Content-Type");
        System.out.println("Content-Length: " + bytes.length);
        System.out.println();
        System.out.write(bytes, 0, bytes.length);
        System.out.flush();
    }

    private static String escapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }
}