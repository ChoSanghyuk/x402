import '@testing-library/jest-dom'

// Mock Next.js server components and Request/Response
global.Request = class Request {
  constructor(url, options = {}) {
    this.url = url
    this.method = options.method || 'GET'
    this.headers = new Map()
    
    if (options.headers) {
      Object.entries(options.headers).forEach(([key, value]) => {
        this.headers.set(key.toLowerCase(), value)
      })
    }
  }
  
  headers = {
    get: jest.fn((key) => {
      const mockHeaders = {
        'txid': 'test_tx_id',
        'x-payment': 'test_payment_token',
        'content-type': 'application/json'
      }
      return mockHeaders[key.toLowerCase()] || ''
    })
  }
}

global.Response = class Response {
  constructor(body, options = {}) {
    this.body = body
    this.status = options.status || 200
    this.ok = this.status >= 200 && this.status < 300
    this.headers = options.headers || {}
  }
  
  async json() {
    return typeof this.body === 'string' ? JSON.parse(this.body) : this.body
  }
  
  static json(data, options = {}) {
    return new Response(JSON.stringify(data), {
      ...options,
      headers: {
        'content-type': 'application/json',
        ...options.headers
      }
    })
  }
}

// Mock NextResponse
jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((data, options = {}) => {
      return global.Response.json(data, options)
    })
  }
}))

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}))

// Mock window.btoa and atob for QR code generation
Object.defineProperty(window, 'btoa', {
  writable: true,
  value: jest.fn((str) => Buffer.from(str, 'binary').toString('base64')),
})

Object.defineProperty(window, 'atob', {
  writable: true,
  value: jest.fn((str) => Buffer.from(str, 'base64').toString('binary')),
})

// Mock TextEncoder and TextDecoder
Object.defineProperty(global, 'TextEncoder', {
  writable: true,
  value: jest.fn(() => ({
    encode: jest.fn((str) => new Uint8Array(Buffer.from(str, 'utf8')))
  }))
})

Object.defineProperty(global, 'TextDecoder', {
  writable: true,
  value: jest.fn(() => ({
    decode: jest.fn((buffer) => Buffer.from(buffer).toString('utf8'))
  }))
})

// Mock console.log, console.error for cleaner test output
const originalConsoleLog = console.log
const originalConsoleError = console.error

beforeAll(() => {
  console.log = jest.fn()
  console.error = jest.fn()
})

afterAll(() => {
  console.log = originalConsoleLog
  console.error = originalConsoleError
})

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks()
})

// Mock IntersectionObserver for components that might use it
global.IntersectionObserver = jest.fn(() => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  unobserve: jest.fn(),
}))

// Mock ResizeObserver for components that might use it  
global.ResizeObserver = jest.fn(() => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  unobserve: jest.fn(),
}))