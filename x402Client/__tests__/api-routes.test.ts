/**
 * API Routes Tests  
 * Tests the API routes that handle server communication
 */

// Mock fetch for API route testing
const mockFetch = jest.fn()
global.fetch = mockFetch

// Mock config
jest.mock('@/lib/config', () => ({
  config: {
    backendUrl: 'http://localhost:8080',
    endpoints: {
      freeJoke: '/free-joke',
      premiumJoke: '/premium-joke'
    }
  }
}))

import { GET as freeJokeHandler } from '@/app/api/free-joke/route'
import { GET as premiumJokeHandler } from '@/app/api/premium-joke/route'

describe('API Routes Tests', () => {
  beforeEach(() => {
    mockFetch.mockClear()
  })

  describe('Free Joke API Route', () => {
    test('should forward request to backend with txId header', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: async () => ({
          joke: 'Free joke content',
          type: 'free'
        })
      }
      mockFetch.mockResolvedValueOnce(mockResponse)

      const mockRequest = {
        headers: {
          get: jest.fn((key) => {
            if (key === 'txId') return 'test_tx_id'
            return null
          })
        }
      } as any

      const response = await freeJokeHandler(mockRequest)
      const responseData = await response.json()

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8080/free-joke',
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'txId': 'test_tx_id'
          }
        }
      )

      expect(responseData).toEqual({
        joke: 'Free joke content',
        type: 'free'
      })
    })

    test('should handle 402 response from backend', async () => {
      const mockResponse = {
        ok: false,
        status: 402,
        json: async () => ({
          url: 'payment://test',
          txId: 'new_tx_id',
          message: 'Payment required'
        })
      }
      mockFetch.mockResolvedValueOnce(mockResponse)

      const mockRequest = {
        headers: {
          get: jest.fn(() => '')
        }
      } as any

      const response = await freeJokeHandler(mockRequest)
      const responseData = await response.json()

      expect(response.status).toBe(402)
      expect(responseData).toEqual({
        url: 'payment://test',
        txId: 'new_tx_id',
        message: 'Payment required'
      })
    })
  })

  describe('Premium Joke API Route', () => {
    test('should forward request with X-PAYMENT header', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: async () => ({
          joke: 'Premium joke content',
          type: 'premium'
        })
      }
      mockFetch.mockResolvedValueOnce(mockResponse)

      const mockRequest = {
        headers: {
          get: jest.fn((key) => {
            if (key === 'txId') return 'test_tx_id'
            if (key === 'X-PAYMENT') return 'payment_token_123'
            return null
          })
        }
      } as any

      const response = await premiumJokeHandler(mockRequest)
      
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8080/premium-joke',
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'txId': 'test_tx_id'
          }
        }
      )
    })

    test('should handle payment failure from backend', async () => {
      const mockResponse = {
        ok: false,
        status: 401,
        json: async () => ({
          error: 'Invalid payment token'
        })
      }
      mockFetch.mockResolvedValueOnce(mockResponse)

      const mockRequest = {
        headers: {
          get: jest.fn(() => '')
        }
      } as any

      const response = await premiumJokeHandler(mockRequest)
      const responseData = await response.json()

      expect(response.status).toBe(401)
      expect(responseData.message).toContain('Failed to fetch premium joke')
    })

    test('should handle server errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const mockRequest = {
        headers: {
          get: jest.fn(() => '')
        }
      } as any

      const response = await premiumJokeHandler(mockRequest)
      const responseData = await response.json()

      expect(response.status).toBe(500)
      expect(responseData.message).toBe('Internal server error')
    })
  })
})