package com.seller.x402.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.ResponseEntity;
import java.util.HashMap;
import java.util.Map;

@RestController
public class x402Controller {

    @GetMapping("/free-joke")
    public ResponseEntity<Map<String, String>> freeJoke() {
        Map<String, String> jokeResponse = new HashMap<>();
        jokeResponse.put("joke", "What's a programmer's favorite place? The Foo Bar!");
        jokeResponse.put("type", "premium");
        
        return ResponseEntity.ok(jokeResponse);
    }

    @GetMapping("/premium-joke")
    public ResponseEntity<Map<String, String>> premiumJoke(
        @RequestHeader(value = "X-PAYMENT", required = false) String xpayment,
        @RequestHeader(value = "txId", required = false) String txId
    ) {
        Map<String, String> jokeResponse = new HashMap<>();
        jokeResponse.put("joke", "Why do java developers wear glasses? Because they don't C#!");
        jokeResponse.put("type", "premium");
        
        return ResponseEntity.ok(jokeResponse);
    }

    // @PostMapping("/tx-settled")
    // public ResponseEntity<Map<String, String>> txSettled() {
    //     Map<String, String> txSettledResponse = new HashMap<>();
    //     txSettledResponse.put("message", "TX settled");
    //     return ResponseEntity.ok(txSettledResponse);
    // }
}

