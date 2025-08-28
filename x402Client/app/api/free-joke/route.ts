import { NextResponse } from 'next/server'
import { config } from '@/lib/config'

export async function GET(request: Request) {
  try {
    // Extract txId from request headers (for consistency with premium-joke)
    const txId = request.headers.get('txId') || ''
    
    const response = await fetch(`${config.backendUrl}${config.endpoints.freeJoke}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'txId': txId
      },
    })

    const data = await response.json()

    if (response.ok) {
      return NextResponse.json(data, { status: 200 })
    } else {
      // For 402 responses, return the original data structure
      if (response.status === 402) {
        return NextResponse.json(data, { status: 402 })
      } else {
        return NextResponse.json(
          { message: data.message || 'Failed to fetch free joke' },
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