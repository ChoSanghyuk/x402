# Go x402

## Installation

```bash
go get github.com/coinbase/x402/go
```

## Usage

### Accepting x402 Payments with a [Gin](https://github.com/gin-gonic/gin) Resource Server

```go
package main

import (
	"math/big"

	x402gin "github.com/coinbase/x402/go/pkg/gin"
	"github.com/gin-gonic/gin"
)

func main() {
	r := gin.Default()

	r.GET(
		"/joke",
		x402gin.PaymentMiddleware(
			big.NewFloat(0.0001),
			"0x209693Bc6afc0C5328bA36FaF03C514EF312287C",
			x402gin.WithFacilitatorURL("https://x402.org/facilitator"),
			x402gin.WithResource("http://localhost:4021/joke"),
		),
		func(c *gin.Context) {
			c.JSON(200, gin.H{
				"joke": "Why do programmers prefer dark mode? Because light attracts bugs!",
			})
		},
	)

	r.Run(":4021") // Start the server on 0.0.0.0:4021 (for windows "localhost:4021")
}
```



## Structure



### paymentRequirements

| **Field**         | **Type**         | **Meaning**                                                  |
| ----------------- | ---------------- | ------------------------------------------------------------ |
| Scheme            | string           | Scheme of the payment protocol to use                        |
| Network           | string           | Network of the blockchain to send payment on                 |
| MaxAmountRequired | string           | Maximum amount required to pay for the resource in atomic units of the asset( == Amount) |
| Resource          | string           | URL of resource to pay for                                   |
| Description       | string           | Description of the resource                                  |
| MimeType          | string           | MIME type of the resource response                           |
| PayTo             | string           | Address to pay value to                                      |
| MaxTimeoutSeconds | int              | Maximum time in seconds for the resource server to respond   |
| Asset             | string           | Address of the EIP-3009 compliant ERC20 contract             |
| OutputSchema      | *json.RawMessage | Output schema of the resource response                       |
| Extra             | *json.RawMessage | Extra information about the payment details specific to the scheme |

- Scheme

  - exact : a precise amount EVM-based payment using EIP-3009
  - lnurl : for Lightning Network payments.
  - onchain : for direct blockchain transfers.

- Network

  - Ethereum
  - Polygon
  - Avalanche

- Resource

  - https://api.example.com/premium-joke

- MimeType

  - application/json
  - image/png
  - text/html

- Extra

  - `exact` scheme case

    - expects extra to contain the records name and version pertaining to asset

    ```json
    "extra": {
    		"name": "USD Coin",
    		"version": "2"
    }
    ```

    





















