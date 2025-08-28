"use client"

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CreditCard, RefreshCw, Home } from 'lucide-react'

interface PaymentErrorBoundaryState {
  hasError: boolean
  error?: Error
}

interface PaymentErrorBoundaryProps {
  children: React.ReactNode
  onRetry?: () => void
  onGoHome?: () => void
}

export class PaymentErrorBoundary extends React.Component<PaymentErrorBoundaryProps, PaymentErrorBoundaryState> {
  constructor(props: PaymentErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): PaymentErrorBoundaryState {
    return {
      hasError: true,
      error
    }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      hasError: true,
      error
    })

    console.error('PaymentErrorBoundary caught a payment-related error:', error, errorInfo)
  }

  resetError = () => {
    this.setState({ hasError: false, error: undefined })
  }

  render() {
    if (this.state.hasError) {
      const isNetworkError = this.state.error?.message.includes('fetch') || 
                            this.state.error?.message.includes('network') ||
                            this.state.error?.message.includes('Network')
      
      const isPaymentError = this.state.error?.message.includes('402') ||
                            this.state.error?.message.includes('payment') ||
                            this.state.error?.message.includes('결제')

      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center text-orange-600">
                <CreditCard className="h-5 w-5 mr-2" />
                결제 시스템 오류
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertDescription>
                  {isNetworkError && (
                    "네트워크 연결에 문제가 있습니다. 인터넷 연결을 확인하고 다시 시도해주세요."
                  )}
                  {isPaymentError && (
                    "결제 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요."
                  )}
                  {!isNetworkError && !isPaymentError && (
                    "결제 시스템에서 예기치 않은 오류가 발생했습니다."
                  )}
                </AlertDescription>
              </Alert>

              {process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="mt-4">
                  <summary className="text-sm text-gray-600 cursor-pointer">
                    오류 상세 정보 (개발 모드)
                  </summary>
                  <div className="mt-2 p-3 bg-gray-100 rounded text-xs font-mono overflow-auto max-h-32">
                    {this.state.error.message}
                  </div>
                </details>
              )}

              <div className="space-y-2">
                <Button 
                  onClick={() => {
                    this.resetError()
                    this.props.onRetry?.()
                  }} 
                  className="w-full"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  결제 다시 시도
                </Button>
                
                <Button 
                  onClick={() => {
                    this.resetError()
                    this.props.onGoHome?.()
                  }}
                  variant="outline" 
                  className="w-full"
                >
                  <Home className="h-4 w-4 mr-2" />
                  처음으로 돌아가기
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }

    return this.props.children
  }
}