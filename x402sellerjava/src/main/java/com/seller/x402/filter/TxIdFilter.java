package com.seller.x402.filter;

import java.io.IOException;
import java.math.BigInteger;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

import com.seller.x402.external.coinbase.util.Json;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class TxIdFilter implements Filter {

    private static final Logger log = LoggerFactory.getLogger(TxIdFilter.class);

    private final Map<String, BigInteger> priceTable;

    private final Map<String, TxStatus> txStatusMap;

    public TxIdFilter(Map<String, BigInteger> priceTable) {
        this.priceTable = Objects.requireNonNull(priceTable);
        this.txStatusMap = new HashMap<>();
    }

     @Override
    public void doFilter(ServletRequest req,
                         ServletResponse res,
                         FilterChain     chain)
            throws IOException, ServletException {

        if (!(req instanceof HttpServletRequest) ||
            !(res instanceof HttpServletResponse)) {
            chain.doFilter(req, res);          // non-HTTP
            return;
        }

        HttpServletRequest  request  = (HttpServletRequest)  req;
        HttpServletResponse response = (HttpServletResponse) res;
        String              path     = request.getRequestURI();

        /* -------- path is free? skip check ----------------------------- */
        if (!priceTable.containsKey(path)) {
            chain.doFilter(req, res);
            return;
        }

        String txId = request.getHeader("txId");
        log.info("요청 시작. txId: {}, 상태: {}", txId, txStatusMap.get(txId));
        switch (txStatusMap.getOrDefault(txId, TxStatus.EMPTY)) {
            case EMPTY:
                if (txId == null || txId.isEmpty()){
                    txId = respondEmptyTxId(response);
                    break;
                } else {
                    respondError(response, "Invalid txId");
                    return;
                }
            case PROCESS:
                chain.doFilter(req, res);
                if (response.getStatus() != 200) {
                    return ;
                }
                break;
            case USED:
                respondError(response, "TX already used");
                break;
            default:
                respondError(response, "Invalid txId Status");
        }
        txStatusMap.put(txId, txStatusMap.getOrDefault(txId, TxStatus.EMPTY).next());
        log.info("요청 결과. txId: {}, 상태: {}", txId, txStatusMap.get(txId));
    }


    private String respondEmptyTxId(HttpServletResponse resp) throws IOException {

        Map<String, String> emptyTxIdResponse = new HashMap<>();
        String uuid = UUID.randomUUID().toString();
        emptyTxIdResponse.put("txId", uuid);
        emptyTxIdResponse.put("url", "http://localhost:8080/premium-joke");

        resp.setStatus(HttpServletResponse.SC_PAYMENT_REQUIRED);
        resp.setContentType("application/json");

        resp.getWriter().write(Json.MAPPER.writeValueAsString(emptyTxIdResponse));

        return uuid;
    }

    private void respondError(HttpServletResponse resp, String error) throws IOException {

        Map<String, String> errorResponse = new HashMap<>();
        errorResponse.put("error", error);

        resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
        resp.setContentType("application/json");

        resp.getWriter().write(Json.MAPPER.writeValueAsString(errorResponse));


    }
}