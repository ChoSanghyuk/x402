# x402 seller client



## 개요

x402 seller server에 요청을 보내는 client 코드입니다.

client는 서버와 AI agent 사이의 **전달자** 역할과 성공한 요청에 대해선 컨텐츠를 보여주는 **제공자** 역할을 수행합니다. 

(서버한테서 받은 txId와 서버 url 정보는 AI agent에게 전달하며, AI agent가 생성한 X-PAYMENT 헤더는 서버에게 전달)



## 실행

### 세팅

```
npm install
```

### 실행

```
npm run dev
```



## 워크 플로우

<img src="./assets/image-20250828111242282.png" alt="image-20250828111242282" style="zoom:50%;" />



1. premium 서비스 요청 (txId 미존재)
2. 서버 402 응답 (txId 및 서버 url 제공)
3. txId 및 서버 url을 QR 데이터로 제공
4. AI agent는 txId와 서버 url을 정보를 받아 server와 직접 통신. `X-PAYMENT`헤더 생성
5. `x402PaymentResult` 라는 이름의 이벤트에 'X-PAYMENT' 헤더를 담아 전달`
6. client는 `x402PaymentResult` 이벤트를 읽어 X-PAYMENT 정보 가져옴
7. X-PAYMENT 값을 담아서 서버에 재요청
8. 200 반환 시, 받은 컨텐츠 제공
9. 실패 반환 시, 오류 메시지 제공



:bulb: AI agent 없이 사용할 경우, 브라우저에서 수작업으로 이벤트를 발생시킵니다.

브라우저 > 개발자 모드 > console

```js
window.dispatchEvent(new CustomEvent('x402PaymentResult', {
  detail: {
    'X-PAYMENT': 'manual_test_token_123'
  }
}))
```





## x402 데이터 규격



### Sever => Client

```json
{
  // Version of the x402 payment protocol
  x402Version: int,

  // List of payment requirements that the resource server accepts. A resource server may accept on multiple chains, or in multiple currencies.
  accepts: [paymentRequirements]

  // Message from the resource server to the client to communicate errors in processing payment
  error: string
}
```

#### paymentRequirements

| **Field**         | **Type**         | **Meaning**                                                  |
| ----------------- | ---------------- | ------------------------------------------------------------ |
| Scheme            | string           | 사용할 결제 scheme (ex. exact, Inurl, onchain)               |
| Network           | string           | 결제가 진행될 블록체인 네트워크 (ex. Ethereum, Polygon, Avalanche ) |
| MaxAmountRequired | string           | 리소스에 대해 지불해야 하는 최대 금액 ( == Amount)           |
| Resource          | string           | 결제 대상 리소스의 URL                                       |
| Description       | string           | 리소스 설명                                                  |
| MimeType          | string           | 응답 MIME type  (application/json, image/png, text/html)     |
| PayTo             | string           | asset을 전송받을 목적지 주소                                 |
| MaxTimeoutSeconds | int              | 리소스 서버가 응답하는 최대 시간(초)                         |
| Asset             | string           | 결제 대상 ERC-20 컨트랙트 주소                               |
| OutputSchema      | *json.RawMessage | 리소스 응답 출력 스키마                                      |
| Extra             | *json.RawMessage | 해당 방식에 특정한 결제 세부사항에 대한 추가 정보            |



### Client => Sever

:bulb: 아래의 json 데이터가 base64 인코딩되어  `X-PAYMENT` header로 들어가 있어야 함

```json
{
  // Version of the x402 payment protocol
  x402Version: number;

  // scheme is the scheme value of the accepted `paymentRequirements` the client is using to pay
  scheme: string;

  // network is the network id of the accepted `paymentRequirements` the client is using to pay
  network: string;

  // payload is scheme dependent
  payload: <scheme dependent>;
}
```

####payload

- `<scheme dependent>`

  - 각각의 결제 scheme은 결제를 완료하는 데 필요한 작업에 따라 서로 다른 운영 기능을 가질 수도 있다

    :bulb: scheme : 구체적이고 확정된 것 / schema : 대략적인 계획이나 도식

  - x402 정의된 scheme : https://github.com/coinbase/x402/tree/main/specs/schemes

- `exact` scheme

  ```json
  {
    "signature": "{서명값}",
    "authorization": {
      "from": "{송신 주소}",
      "to": "{수신 주소}",
      "value": "{value}",
      "validAfter": "{Unix Timestamp}",
      "validBefore": "{Unix Timestamp}",
      "nonce": "{random 32-byte nonce}" // 16진수 64자리
    }
  }
  ```

#### Full `X-PAYMENT` header 예시

```json
{
  "x402Version": 1,
  "scheme": "exact",
  "network": "base-sepolia",
  "payload": {
    "signature": "0x2d6a7588d6acca505cbf0d9a4a227e0c52c6c34008c8e8986a1283259764173608a2ce6496642e377d6da8dbbf5836e9bd15092f9ecab05ded3d6293af148b571c",
    "authorization": {
      "from": "0x857b06519E91e3A54538791bDbb0E22373e36b66",
      "to": "0x209693Bc6afc0C5328bA36FaF03C514EF312287C",
      "value": "10000",
      "validAfter": "1740672089",
      "validBefore": "1740672154",
      "nonce": "0xf3746613c2d920b5fdabc0856f2aeb2d4f88ee6037b8cc5d04a71a4462f13480"
    }
  }
}
```







