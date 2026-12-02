import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '알 수 없는 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let detail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error) detail = parsed.error;
      } catch {
        // Keep original message
      }

      return (
        <div className="min-h-screen bg-[#F2F4F6] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl border border-[#E5E8EB] p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FFEBEE] text-[#F04452] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-extrabold text-[#191F28]">
                동기화 중 문제가 발생했어요
              </h1>
              <p className="text-xs sm:text-sm text-[#4E5968] break-words">
                {detail}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] bg-[#3182F6] hover:bg-[#1B64DA] text-white font-bold text-sm rounded-2xl inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>새로고침하기</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
