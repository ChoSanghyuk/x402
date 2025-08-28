# x402 seller server



## 개요

coinbase의 x402 표준 java 소스를 Spring 프레임워크로 감싼 소스 코드입니다.

local 모드에서는 facilitator 없이 동작할 수 있도록 mock이 구현되어 있습니다.



## 소스 코드



### API

- 정의 위치
  - `src/main/java/com/seller/x402/controller/x402Controller.java`


- API 목록

  - `free-joke` 
    - 402 필터 미적용. 컨텐츠 즉시 반환

  - `premium-joke`
    - 402 필터 적용. 필터 통과 후 반환




### Filter

- 정의 위치
  - `src/main/java/com/seller/x402/filter/`

- 종류
  - `PaymentFilter`
  
    - coinbase 제공 소스 코드
    - 필드
      ```java
      private final String                       payTo;
      private final Map<String, BigInteger>      priceTable;   // path → amount
      private final FacilitatorClient            facilitator;	
      ```
  
      - `payTo` : 판매자 지갑 주소
      - `priceTable` : key = url path, value = price
      - `FacilitatorClient` : Facilitator
  
    - 주요 로직
  
      - **key로 미등록된 path에 대해서는 필터 스킵**
      - X-PAYMENT 헤더 값이 없다면 x402 표준 오류 반환 (상태 코드 402 및 PaymentRequired 반환)
      - X-PAYMENT 존재 시, faciliator에 검증과 정산 요청
  
  - `PaymentFilterMock`
  
    - faciliator 구현 전 사용할 로컬 테스트 용 Mock
    - 주요 로직
      - **key로 미등록된 path에 대해서는 필터 스킵**
      - X-PAYMENT 헤더 값이 없다면 x402 표준 오류 반환 (상태 코드 402 및 PaymentRequired 반환)
      - X-PAYMENT 존재 시, **검증과 정산 성공 처리**(:bulb: 현재는 X-PAYMENT 헤더에 값이 존재만 한다면 성공처리 하고 있습니다.)
  
  - `TxIdFilter`
  
    - 요청의 상태 관리를 txId로 담당하는 임시 필터. (:bulb: 사용자 인증 방안이 정해지지 않아, 임시로 txId로 요청의 상태를 관리)
    - TX 상태
      - `EMPTY` : TX 생성 전 상태.
      - `PROCESS` : TX 진행 중.
      - `USED` : TX 정산 성공 후, 콘텐츠 제공 완료
    - 주요 로직
      - txId 헤더 값이 없다면, txId 생성 및 활성화(`PROCESS`) 후 반환
      - txId `EMPTY` 일 경우, 활성화(`PROCESS`) 후 반환
      - txId가 `PROCESS` 일 경우, 이후 필터로 요청 전달
      - txId가 `USED` 일 경우, 사용 완료 오류 반환
  



### config

- 정의 위치
  - `src/main/java/com/seller/x402/config/`
- 개요
  - Spring bean 관리
  - Filter 순서 정의



### external/coinbase

- 정의 위치
  - `src/main/java/com/seller/x402/external/coinbase`
- 개요
  - coinbase 제공 소스 코드
  - `PaymentFilter`가 의존성을 가짐



### application.properties

- 정의 위치
  - `src/main/resources/application.properties`

- 개요
  - `config`에서 정의하는 bean에 대한 profile 지정



## 로컬 테스트 경우의 수



![image-20250828105957646](./assets/image-20250828105957646.png)

