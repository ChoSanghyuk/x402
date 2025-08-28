package main

import (
	"fmt"
	"io"
	"math/big"
	"os"

	"github.com/coinbase/x402/go/internal/cache"
	"github.com/coinbase/x402/go/pkg/coinbasefacilitator"
	x402gin "github.com/coinbase/x402/go/pkg/gin"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env file if it exists
	if err := godotenv.Load(); err != nil {
		fmt.Println("Warning: .env file not found. Using environment variables.")
	}

	// Check for required environment variables
	apiKeyID := os.Getenv("CDP_API_KEY_ID")
	apiKeySecret := os.Getenv("CDP_API_KEY_SECRET")
	payTo := os.Getenv("ADDRESS")

	if apiKeyID == "" || apiKeySecret == "" || payTo == "" {
		fmt.Println("Error: CDP_API_KEY_ID, CDP_API_KEY_SECRET, and ADDRESS environment variables must be set")
		fmt.Println("Please set these variables in your .env file or environment")
		fmt.Println("Example .env file:")
		fmt.Println("CDP_API_KEY_ID=your_key_id")
		fmt.Println("CDP_API_KEY_SECRET=your_key_secret")
		fmt.Println("ADDRESS=your_wallet_address")
		os.Exit(1)
	}

	// Create facilitator config with CDP auth
	facilitatorConfig := coinbasefacilitator.CreateFacilitatorConfig(apiKeyID, apiKeySecret)

	r := gin.Default()

	// Add CORS middleware at the very beginning of all requests
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Length", "Content-Type", "Accept", "Authorization", "X-PAYMENT", "X-PAYMENT-RESPONSE"},
		ExposeHeaders:    []string{"Content-Length", "X-PAYMENT-RESPONSE"},
		AllowCredentials: true,
		MaxAge:           12 * 60 * 60, // 12 hours
	}))

	// Protected endpoint that costs $0.01 USDC
	r.GET(
		"/premium-joke",
		func(c *gin.Context) {
			txId := c.GetHeader("txId")
			switch cache.InMemoryTxMap[txId] {
			case cache.TxStatusEmpty:
				txId = uuid.New().String()
				cache.InMemoryTxMap[txId] = cache.TxStatusCreated
				c.JSON(402, gin.H{
					"url":  "http://localhost:4021/premium-joke",
					"txId": txId,
				})
				c.Abort() // Stop the middleware chain
				return
			case cache.TxStatusCreated:
				// Continue to payment middleware
				c.Next()
			case cache.TxStatusSettled:
				// Payment already completed, return the joke
				c.JSON(200, gin.H{
					"joke": "Why do Java developers wear glasses? Because they don't C#!",
					"type": "premium",
				})
				cache.InMemoryTxMap[txId] = cache.TxStatusUsed
				c.Abort() // Stop the middleware chain
				return
			case cache.TxStatusUsed:
				// Payment already completed, return the joke
				c.JSON(400, gin.H{
					"error": "TX already used",
				})
				c.Abort() // Stop the middleware chain
				return
			default:
				c.JSON(400, gin.H{
					"error": "Invalid TX status",
				})
				c.Abort() // Stop the middleware chain
				return
			}
		},
		x402gin.PaymentMiddleware(
			big.NewFloat(0.01), // $0.01 USD
			payTo,              // Your wallet address
			x402gin.WithFacilitatorConfig(facilitatorConfig),
			x402gin.WithDescription("A premium programming joke"),
			x402gin.WithResource("https://api.example.com/premium-joke"),
			x402gin.WithTestnet(false), // Use mainnet!
		),
	)

	// Free endpoint for comparison
	r.GET("/free-joke", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"joke": "What's a programmer's favorite place? The Foo Bar!",
			"type": "free",
		})
	})

	r.POST("/tx-settled", func(c *gin.Context) {
		txId := c.PostForm("txId")
		body, _ := io.ReadAll(c.Request.Body)
		fmt.Println("body", string(body))
		cache.InMemoryTxMap[txId] = cache.TxStatusSettled
		c.JSON(200, gin.H{
			"message": "TX settled",
		})
	})

	fmt.Println("Starting mainnet example server on :4021")
	fmt.Println("- Free joke available at: http://localhost:4021/free-joke")
	fmt.Println("- Premium joke (costs $0.01) available at: http://localhost:4021/premium-joke")
	fmt.Println("Make sure CDP_API_KEY_ID and CDP_API_KEY_SECRET are set in your environment")

	if err := r.Run(":4021"); err != nil {
		fmt.Printf("Error starting server: %v\n", err)
		os.Exit(1)
	}
}
