package com.seller.x402.config;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.seller.x402.external.coinbase.client.HttpFacilitatorClient;
import com.seller.x402.filter.PaymentFilter;
import com.seller.x402.filter.PaymentFilterMock;
import com.seller.x402.filter.TxIdFilter;

import java.util.Map;
import java.math.BigInteger;
import org.springframework.context.annotation.Profile;

@Configuration
public class FilterConfig {
    
    @Bean
    @Profile("dev")
    public FilterRegistrationBean<PaymentFilter> paymentFilterBean() {

        FilterRegistrationBean<PaymentFilter> bean = new FilterRegistrationBean<>();

        // Configure your payment filter with required parameters
        String payTo = "your-wallet-address";
        Map<String, BigInteger> priceTable = Map.of(
            "/premium-joke", BigInteger.valueOf(1000000) // 1.00 USDC. 여기에 키로 등록된 패스에 대해서만 필터링 적용.
        );
        HttpFacilitatorClient httpFacilitatorClient = new HttpFacilitatorClient("http://localhost:8080");
        bean.setFilter(new PaymentFilter(payTo, priceTable, httpFacilitatorClient));

        bean.addUrlPatterns("/*");
        bean.setOrder(1);
        // You'll need to inject or create a FacilitatorClient
        return bean;
    }

    @Bean
    @Profile("local")
    public FilterRegistrationBean<TxIdFilter> txIdFilterBean() {
        FilterRegistrationBean<TxIdFilter> bean = new FilterRegistrationBean<>();

        Map<String, BigInteger> priceTable = Map.of(
            "/premium-joke", BigInteger.valueOf(1000000) // 1.00 USDC. 여기에 키로 등록된 패스에 대해서만 필터링 적용.
        );
        bean.setFilter(new TxIdFilter(priceTable));

        bean.addUrlPatterns("/*");
        bean.setOrder(1);

        return bean;
    }

    @Bean
    @Profile("local")
    public FilterRegistrationBean<PaymentFilterMock> paymentFilterMockBean() {

        FilterRegistrationBean<PaymentFilterMock> bean = new FilterRegistrationBean<>();

        String payTo = "your-wallet-address";
        Map<String, BigInteger> priceTable = Map.of(
            "/premium-joke", BigInteger.valueOf(1000000)
        );
        HttpFacilitatorClient httpFacilitatorClient = new HttpFacilitatorClient("");
        bean.setFilter(new PaymentFilterMock(payTo, priceTable, httpFacilitatorClient));

        bean.addUrlPatterns("/*");
        bean.setOrder(2);

        return bean;
    }
}
