package com.seller.x402.filter;

import java.io.IOException;
import java.math.BigInteger;
import java.util.Map;
import java.util.Objects;

import com.seller.x402.external.coinbase.client.FacilitatorClient;
import com.seller.x402.external.coinbase.model.PaymentRequiredResponse;
import com.seller.x402.external.coinbase.model.PaymentRequirements;
import com.seller.x402.external.coinbase.util.Json;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class PaymentFilterMock implements Filter {

    private final String                       payTo;
    private final Map<String, BigInteger>      priceTable;   // path → amount
    private final FacilitatorClient facilitator;

     public PaymentFilterMock(String payTo,
                         Map<String, BigInteger> priceTable,
                         FacilitatorClient facilitator) {
        this.payTo       = Objects.requireNonNull(payTo);
        this.priceTable  = Objects.requireNonNull(priceTable);
        this.facilitator    = facilitator; 
    }

     /* ------------------------------------------------ core -------------- */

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

        
        String header = request.getHeader("X-PAYMENT");
        if (header == null || header.isEmpty()) {
            respond402(response, path, null);
            return ;
        }

        chain.doFilter(req, res);
    }

     /** Build a PaymentRequirements object for the given path and price. */
    private PaymentRequirements buildRequirements(String path) {
        PaymentRequirements pr = new PaymentRequirements();
        pr.scheme            = "exact";
        pr.network           = "base-sepolia";
        pr.maxAmountRequired = priceTable.get(path).toString();
        pr.asset             = "USDC";               // adjust for your token
        pr.resource          = path;
        pr.mimeType          = "application/json";
        pr.payTo             = payTo;
        pr.maxTimeoutSeconds = 30;
        return pr;
    }
    /** Write a JSON 402 response. */
    private void respond402(HttpServletResponse resp,
                            String             path,
                            String             error)
            throws IOException {

        resp.setStatus(HttpServletResponse.SC_PAYMENT_REQUIRED);
        resp.setContentType("application/json");

        PaymentRequiredResponse prr = new PaymentRequiredResponse();
        prr.x402Version = 1;
        prr.accepts.add(buildRequirements(path));
        prr.error = error;

        resp.getWriter().write(Json.MAPPER.writeValueAsString(prr));
    }
}