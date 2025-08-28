import { NextResponse } from 'next/server'
import { config } from '@/lib/config'

export async function GET(request: Request) {
  try {
    // Extract txId from request headers
    const txId = request.headers.get('txId') || ''
    const xPayment = request.headers.get('X-PAYMENT') || ''
    
    const response = await fetch(`${config.backendUrl}${config.endpoints.premiumJoke}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'txId': txId,
        'X-PAYMENT': xPayment
      },
    })

    const data = await response.json()
    
    console.log('Backend response status:', response.status)
    console.log('Backend response data:', data)

    if (response.ok) {
      return NextResponse.json(data, { status: 200 })
    } else {
      // For 402 responses, return the original data structure
      if (response.status === 402) {
        return NextResponse.json(data, { status: 402 })
      } else {
        return NextResponse.json(
          { message: 'Failed to fetch premium joke. ' +  data.error },
          { status: response.status }
        )
      }
    }
  } catch (error) {
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    )
  }
} 