package facilitatorclient

import (
	"errors"
	"fmt"

	"github.com/coinbase/x402/go/pkg/types"
)

type FacilitatorClientMock struct {
}

func NewFacilitatorClientMock() *FacilitatorClientMock {
	return &FacilitatorClientMock{}
}

func (c *FacilitatorClientMock) Verify(payload *types.PaymentPayload, requirements *types.PaymentRequirements) (*types.VerifyResponse, error) {
	if payload.Scheme == "verify-fail" {
		invalidReason := "verify fail"
		// return &types.VerifyResponse{
		// 	IsValid:       false,
		// 	InvalidReason: &invalidReason,
		// 	Payer:         nil,
		// }, nil
		return nil, errors.New(invalidReason)
	}
	return &types.VerifyResponse{
		IsValid:       true,
		InvalidReason: nil,
		Payer:         nil,
	}, nil
}

func (c *FacilitatorClientMock) Settle(payload *types.PaymentPayload, requirements *types.PaymentRequirements) (*types.SettleResponse, error) {

	fmt.Println("settle", payload.Scheme)
	if payload.Scheme == "settle-fail" {
		invalidReason := "settle fail"
		// return &types.SettleResponse{
		// 	Success:     false,
		// 	ErrorReason: &invalidReason,
		// 	Transaction: "0x123",
		// 	Network:     "mainnet",
		// 	Payer:       nil,
		// }, nil
		return nil, errors.New(invalidReason)
	}
	return &types.SettleResponse{
		Success:     true,
		ErrorReason: nil,
		Transaction: "0x123",
		Network:     "mainnet",
		Payer:       nil,
	}, nil
}
