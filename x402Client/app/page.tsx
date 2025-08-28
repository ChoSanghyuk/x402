"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Loader2, RefreshCw, Smile, Crown } from 'lucide-react'
import { config } from "@/lib/config"
import QRCode from "react-qr-code"
import { PaymentErrorBoundary } from "@/components/PaymentErrorBoundary"
import { ErrorBoundary } from "@/components/ErrorBoundary"

interface JokeResponse {
  status: number
  data?: {
    joke?: string
    setup?: string
    punchline?: string
    type?: string
  }
  error?: string
}


interface QRData {
  url: string
  txId: string
}

export default function JokePage() {
  const [jokeResponse, setJokeResponse] = useState<JokeResponse | null>(null)
  const [qrData, setQrData] = useState<QRData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedType, setSelectedType] = useState<'free' | 'premium' | null>(null)


  const generateQRData = (accepts: string) => {
    return btoa(accepts) // Base64 encode the accepts field
  }

  const handlePaymentResult = (event: CustomEvent) => {
    try {
      console.log('x402PaymentResult event received:', event)
      console.log('Current state - selectedType:', selectedType, 'qrData:', qrData)
      
      const eventData = event.detail
      if (eventData && typeof eventData === 'object' && 'X-PAYMENT' in eventData) {
        const xPaymentToken = eventData['X-PAYMENT']
        
        if (typeof xPaymentToken === 'string' && selectedType) {
          console.log('Processing payment with X-PAYMENT token:', xPaymentToken)
          console.log('Using txId:', qrData?.txId || 'empty')
          fetchJokeWithPayment(selectedType, xPaymentToken, qrData?.txId || '')
        } else {
          console.error('Invalid X-PAYMENT token or no selected type:', { xPaymentToken, selectedType })
        }
      } else {
        console.error('Invalid event data structure:', eventData)
      }
    } catch (error) {
      console.error('Error handling payment result event:', error)
      setError('결제 결과 처리 중 오류가 발생했습니다.')
    }
  }

  useEffect(() => {
    const handlePaymentEvent = (event: Event) => {
      handlePaymentResult(event as CustomEvent)
    }

    window.addEventListener('x402PaymentResult', handlePaymentEvent)

    return () => {
      window.removeEventListener('x402PaymentResult', handlePaymentEvent)
    }
  }, [selectedType, qrData])

  const fetchJokeWithPayment = async (type: 'free' | 'premium', xPaymentToken: string, txId: string) => {
    setLoading(true)
    setError(null)
    
    console.log('fetchJokeWithPayment called with:', { type, xPaymentToken, txId })
    
    try {
      const endpoint = type === 'free' ? '/api/free-joke' : '/api/premium-joke'
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'txId': txId,
        'X-PAYMENT': xPaymentToken
      }
      
      console.log('Request headers:', headers)
      
      const response = await fetch(endpoint, {
        method: 'GET',
        headers,
      })

      const data = await response.json()
      console.log('Response:', { status: response.status, data })
      
      if (response.ok) {
        setJokeResponse({
          status: response.status,
          data: data
        })
      } else {
        console.log('Payment request failed:', response.status, data)
        setJokeResponse({
          status: response.status,
          error: data.message 
        })
        setError(data.message)
      }
    } catch (err) {
      console.error('Payment request error:', err)
      const errorMessage = "결제 요청 중 오류가 발생했습니다."
      setError(errorMessage)
      setJokeResponse({
        status: 500,
        error: errorMessage
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchJoke = async (type: 'free' | 'premium', xPaymentToken?: string) => {
    setLoading(true)
    setError(null)
    setSelectedType(type)
    
    console.log('fetchJoke called with qrData:', qrData)
      try {
        const endpoint = type === 'free' ? '/api/free-joke' : '/api/premium-joke'
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'txId': qrData?.txId || ''
        }
        
        if (xPaymentToken) {
          headers['X-PAYMENT'] = xPaymentToken
        }
        
        console.log('fetchJoke headers:', headers)
        
        const response = await fetch(endpoint, {
        method: 'GET',
        headers,
      })

      const data = await response.json()
      console.log(data)
      
      if (response.ok) {
        setJokeResponse({
          status: response.status,
          data: data
        })
      } else if (response.status === 402) {
        // Handle 402 Payment Required response
        if (!qrData) {
          console.log("QR 정보 저장")
          setQrData({
            url: data.url,
            txId: data.txId
          })
      }
        // return
      } else {
        console.log(response)
        setJokeResponse({
          status: response.status,
          error: data.message 
        })
        setError(data.message)
      }
    } catch (err) {
      const errorMessage = "서버 요청 중 오류가 발생했습니다."
      setError(errorMessage)
      setJokeResponse({
        status: 500,
        error: errorMessage
      })
    } finally {
      setLoading(false)
    }
  }

  const resetSelection = () => {
    setSelectedType(null)
    setJokeResponse(null)
    setQrData(null)
    setError(null)
  }

  const retry = () => {
    setJokeResponse(null)
    setError(null)
  }

  

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">농담을 불러오는 중...</span>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (jokeResponse && jokeResponse.status === 200) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <Card className="max-w-4xl mx-auto">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-green-600 flex items-center">
                {selectedType === 'premium' ? (
                  <>
                    <Crown className="h-6 w-6 mr-2 text-yellow-500" />
                    프리미엄 농담
                  </>
                ) : (
                  <>
                    <Smile className="h-6 w-6 mr-2 text-blue-500" />
                    무료 농담
                  </>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-green-50 p-6 rounded-lg">
                {jokeResponse.data?.joke ? (
                  <p className="text-gray-700 leading-relaxed text-lg">
                    {jokeResponse.data.joke}
                  </p>
                ) : (
                  <div className="space-y-3">
                    <p className="text-gray-700 leading-relaxed text-lg">
                      {jokeResponse.data?.setup}
                    </p>
                    <p className="text-gray-900 font-semibold text-lg">
                      {jokeResponse.data?.punchline}
                    </p>
                  </div>
                )}
                {jokeResponse.data?.type && (
                  <div className="mt-4 text-sm text-gray-500">
                    유형: {jokeResponse.data.type}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button onClick={resetSelection} variant="outline" className="flex-1">
                  다른 농담 선택하기
                </Button>
                <Button 
                  onClick={() => fetchJoke(selectedType!)}
                  className="flex-1"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  새로고침
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8">
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <Button onClick={retry} className="w-full mt-4">
              다시 시도
            </Button>
            <Button onClick={resetSelection} className="w-full mt-4">
                  다른 농담 선택하기
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (qrData) {
    return (
      <PaymentErrorBoundary 
        onRetry={() => fetchJoke(selectedType!)}
        onGoHome={resetSelection}
      >
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="container mx-auto px-4">
            <Card className="max-w-md mx-auto">
              <CardHeader>
                <CardTitle className="text-2xl font-bold text-orange-600 text-center">
                  결제 필요
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* <Alert>
                  <AlertDescription className="text-center">
                    결제 필요. 해당 콘텐츠에 접근하려면 {amount} {tokenName}이 {network}에서 지급되어야 합니다.
                  </AlertDescription>
                </Alert> */}
                
                <ErrorBoundary fallback={({ error, resetError }) => (
                  <Alert variant="destructive">
                    <AlertDescription>
                      QR 코드 생성 중 오류가 발생했습니다.
                      <Button onClick={resetError} variant="outline" size="sm" className="ml-2">
                        다시 시도
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}>
                  <div className="flex justify-center">
                    <div className="bg-white p-4 rounded-lg shadow-sm">
                      <QRCode
                        value={generateQRData(JSON.stringify(qrData))}
                        size={200}
                        style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                      />
                    </div>
                  </div>
                </ErrorBoundary>
                
                <div className="text-center space-y-2">
                  <p className="text-sm text-gray-600">QR 코드를 스캔하여 결제하세요</p>
                  <p className="text-xs text-gray-500 break-all bg-gray-100 p-2 rounded">
                    Base64 데이터: {generateQRData(JSON.stringify(qrData))}
                  </p>
                </div>
                
                <Button onClick={() => fetchJoke(selectedType!)} variant="outline" className="w-full">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  상태 확인
                </Button>
                <Button onClick={resetSelection} variant="outline" className="w-full">
                    다른 농담 선택하기
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </PaymentErrorBoundary>
    )
  }

  if (!jokeResponse) {
    return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-3xl font-bold text-center">
                농담 선택하기
              </CardTitle>
              <p className="text-center text-gray-600 mt-2">
                원하는 농담 유형을 선택하세요
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <ErrorBoundary fallback={({ error, resetError }) => (
                <Alert variant="destructive">
                  <AlertDescription>
                    농담 선택 화면을 불러오는 중 오류가 발생했습니다.
                    <Button onClick={resetError} variant="outline" size="sm" className="ml-2">
                      다시 시도
                    </Button>
                  </AlertDescription>
                </Alert>
              )}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-blue-300">
                    <CardContent 
                      className="p-6 text-center"
                      onClick={() => fetchJoke('free')}
                    >
                      <Smile className="h-16 w-16 mx-auto mb-4 text-blue-500" />
                      <h3 className="text-xl font-semibold mb-2">무료 농담</h3>
                      <p className="text-gray-600 text-sm">
                        기본적인 농담을 무료로 즐겨보세요
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-yellow-300">
                    <CardContent 
                      className="p-6 text-center"
                      onClick={() => fetchJoke('premium')}
                    >
                      <Crown className="h-16 w-16 mx-auto mb-4 text-yellow-500" />
                      <h3 className="text-xl font-semibold mb-2">프리미엄 농담</h3>
                      <p className="text-gray-600 text-sm">
                        고품질의 특별한 농담을 경험해보세요
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </ErrorBoundary>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
}
