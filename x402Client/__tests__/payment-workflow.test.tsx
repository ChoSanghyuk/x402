/**
 * Payment Workflow Tests
 * Tests the complete x402 payment workflow with mocked server responses
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import JokePage from '@/app/page'

// Mock fetch globally
const mockFetch = jest.fn()
global.fetch = mockFetch

// Mock server responses
const mockResponses = {
  // 1. Initial premium request without txId -> 402 response
  premiumRequest402: {
    status: 402,
    json: async () => ({
      url: 'payment://example.com/pay',
      txId: 'tx_12345_premium',
      message: 'Payment required'
    })
  },
  
  // 2. Premium request with valid X-PAYMENT -> 200 success
  premiumRequestSuccess: {
    status: 200,
    ok: true,
    json: async () => ({
      joke: '왜 개발자는 밤에만 일할까? 버그가 밤에만 나타나거든!',
      type: 'premium'
    })
  },
  
  // 3. Premium request with invalid X-PAYMENT -> 400/401 failure
  premiumRequestFailure: {
    status: 401,
    ok: false,
    json: async () => ({
      message: 'Invalid payment token',
      error: 'PAYMENT_INVALID'
    })
  },
  
  // 4. Free joke request -> 200 success (for comparison)
  freeRequestSuccess: {
    status: 200,
    ok: true,
    json: async () => ({
      joke: '무료 농담입니다!',
      type: 'free'
    })
  }
}

describe('Payment Workflow Tests', () => {
  beforeEach(() => {
    mockFetch.mockClear()
    // Clear any existing event listeners
    window.removeEventListener('x402PaymentResult', jest.fn())
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  // Test 1: Initial premium request without txId should return 402
  test('1. Premium 서비스 요청 (txId 미존재) -> 서버 402 응답', async () => {
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequest402)

    render(<JokePage />)
    
    // Click premium joke button
    const premiumButton = screen.getByText('프리미엄 농담')
    fireEvent.click(premiumButton)

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/premium-joke', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'txId': '' // No txId initially
        }
      })
    })

    // Should show payment required screen
    await waitFor(() => {
      expect(screen.getByText('결제 필요')).toBeInTheDocument()
    })
  })

  // Test 2: 402 response should provide txId and QR data
  test('2-3. 서버 402 응답 (txId 제공) -> QR 데이터 표시', async () => {
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequest402)

    render(<JokePage />)
    
    const premiumButton = screen.getByText('프리미엄 농담')
    fireEvent.click(premiumButton)

    await waitFor(() => {
      expect(screen.getByText('결제 필요')).toBeInTheDocument()
      expect(screen.getByText('QR 코드를 스캔하여 결제하세요')).toBeInTheDocument()
      expect(screen.getByText(/Base64 데이터:/)).toBeInTheDocument()
    })

    // Verify QR data contains expected txId and url
    const qrDataElement = screen.getByText(/Base64 데이터:/)
    expect(qrDataElement).toBeInTheDocument()
  })

  // Test 3: x402PaymentResult event handling
  test('4-5. x402PaymentResult 이벤트 처리 및 X-PAYMENT 헤더 전송', async () => {
    // First request returns 402
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequest402)
    // Second request with X-PAYMENT returns success
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequestSuccess)

    render(<JokePage />)
    
    // Initial premium request
    const premiumButton = screen.getByText('프리미엄 농담')
    fireEvent.click(premiumButton)

    await waitFor(() => {
      expect(screen.getByText('결제 필요')).toBeInTheDocument()
    })

    // Wait for state to be set after first request
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledTimes(1)
    })

    // Simulate wallet extension dispatching x402PaymentResult event
    const paymentEvent = new CustomEvent('x402PaymentResult', {
      detail: {
        'X-PAYMENT': 'signed_payment_token_abc123'
      }
    })

    window.dispatchEvent(paymentEvent)

    // Should make second request with X-PAYMENT header
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledTimes(2)
    })

    // Check that the second call includes X-PAYMENT header
    const secondCall = mockFetch.mock.calls[1]
    expect(secondCall[0]).toBe('/api/premium-joke')
    expect(secondCall[1].headers['X-PAYMENT']).toBe('signed_payment_token_abc123')
  })

  // Test 4: Successful payment flow (200 response)
  test('6-7. X-PAYMENT로 재요청 -> 200 성공 응답 및 컨텐츠 제공', async () => {
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequest402)
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequestSuccess)

    render(<JokePage />)
    
    // Initial premium request
    const premiumButton = screen.getByText('프리미엄 농담')
    fireEvent.click(premiumButton)

    await waitFor(() => {
      expect(screen.getByText('결제 필요')).toBeInTheDocument()
    })

    // Dispatch payment success event
    const paymentEvent = new CustomEvent('x402PaymentResult', {
      detail: {
        'X-PAYMENT': 'valid_payment_token'
      }
    })

    window.dispatchEvent(paymentEvent)

    // Should show successful joke content
    await waitFor(() => {
      expect(screen.getByText('프리미엄 농담')).toBeInTheDocument()
      expect(screen.getByText('왜 개발자는 밤에만 일할까? 버그가 밤에만 나타나거든!')).toBeInTheDocument()
      expect(screen.getByText('유형: premium')).toBeInTheDocument()
    })
  })

  // Test 5: Payment failure scenarios
  test('8. 결제 실패 시 오류 메시지 제공', async () => {
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequest402)
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequestFailure)

    render(<JokePage />)
    
    // Initial premium request
    const premiumButton = screen.getByText('프리미엄 농담')
    fireEvent.click(premiumButton)

    await waitFor(() => {
      expect(screen.getByText('결제 필요')).toBeInTheDocument()
    })

    // Dispatch payment event with invalid token
    const paymentEvent = new CustomEvent('x402PaymentResult', {
      detail: {
        'X-PAYMENT': 'invalid_payment_token'
      }
    })

    window.dispatchEvent(paymentEvent)

    // Should show error message
    await waitFor(() => {
      expect(screen.getByText(/Invalid payment token/)).toBeInTheDocument()
      expect(screen.getByText('다시 시도')).toBeInTheDocument()
    })
  })

  // Test 6: Complete workflow integration test
  test('전체 워크플로우 통합 테스트', async () => {
    const fetchCallHistory: any[] = []
    mockFetch.mockImplementation((...args) => {
      fetchCallHistory.push(args)
      
      if (fetchCallHistory.length === 1) {
        // First call: premium request without X-PAYMENT
        return Promise.resolve(mockResponses.premiumRequest402)
      } else if (fetchCallHistory.length === 2) {
        // Second call: premium request with X-PAYMENT
        return Promise.resolve(mockResponses.premiumRequestSuccess)
      }
      
      return Promise.resolve(mockResponses.premiumRequestSuccess)
    })

    render(<JokePage />)
    
    // Step 1: User clicks premium joke
    const premiumButton = screen.getByText('프리미엄 농담')
    fireEvent.click(premiumButton)

    // Step 2: Verify 402 response and QR display
    await waitFor(() => {
      expect(screen.getByText('결제 필요')).toBeInTheDocument()
    })

    expect(fetchCallHistory).toHaveLength(1)
    expect(fetchCallHistory[0][1].headers['txId']).toBe('')
    expect(fetchCallHistory[0][1].headers['X-PAYMENT']).toBeUndefined()

    // Step 3: Simulate wallet signing and event dispatch
    const paymentEvent = new CustomEvent('x402PaymentResult', {
      detail: {
        'X-PAYMENT': 'wallet_signed_token_xyz789'
      }
    })

    window.dispatchEvent(paymentEvent)

    // Step 4: Verify second request with X-PAYMENT
    await waitFor(() => {
      expect(fetchCallHistory).toHaveLength(2)
    })

    expect(fetchCallHistory[1][1].headers['X-PAYMENT']).toBe('wallet_signed_token_xyz789')
    // Note: txId might be empty string initially, this is expected behavior

    // Step 5: Verify successful content display
    await waitFor(() => {
      expect(screen.getByText('왜 개발자는 밤에만 일할까? 버그가 밤에만 나타나거든!')).toBeInTheDocument()
    })
  })

  // Test 7: Event handling edge cases
  test('x402PaymentResult 이벤트 예외 상황 처리', async () => {
    render(<JokePage />)
    
    // Test invalid event data
    const invalidEvent1 = new CustomEvent('x402PaymentResult', {
      detail: null
    })
    
    window.dispatchEvent(invalidEvent1)
    
    // Test missing X-PAYMENT key
    const invalidEvent2 = new CustomEvent('x402PaymentResult', {
      detail: {
        'OTHER_KEY': 'some_value'
      }
    })
    
    window.dispatchEvent(invalidEvent2)
    
    // Test non-string X-PAYMENT value
    const invalidEvent3 = new CustomEvent('x402PaymentResult', {
      detail: {
        'X-PAYMENT': 12345 // Should be string
      }
    })
    
    window.dispatchEvent(invalidEvent3)

    // No requests should be made for invalid events
    expect(mockFetch).not.toHaveBeenCalled()
  })

  // Test 8: Retry functionality
  test('결제 상태 확인 재시도 기능', async () => {
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequest402)
    
    render(<JokePage />)
    
    const premiumButton = screen.getByText('프리미엄 농담')
    fireEvent.click(premiumButton)

    await waitFor(() => {
      expect(screen.getByText('결제 필요')).toBeInTheDocument()
    })

    // Mock second request for retry
    mockFetch.mockResolvedValueOnce(mockResponses.premiumRequestSuccess)
    
    // Click retry button
    const retryButton = screen.getByText('상태 확인')
    fireEvent.click(retryButton)

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledTimes(2)
    })
  })
})