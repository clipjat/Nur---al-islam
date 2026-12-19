import React from 'react';
import {AlertTriangle, RefreshCw} from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App render error:', error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({hasError: false});
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="min-h-screen flex items-center justify-center bg-[#F6F7F4] dark:bg-[#0B1210] px-4 py-10 text-stone-900 dark:text-stone-100"
      >
        <div className="w-full max-w-md rounded-2xl border border-stone-200 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-6 sm:p-8 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-6 w-6" />
          </div>

          <div className="space-y-2">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              দুঃখিত, একটি অপ্রত্যাশিত সমস্যা হয়েছে
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              অ্যাপের এই অংশটি লোড করতে গিয়ে সাময়িক ত্রুটি দেখা দিয়েছে। আপনার সংরক্ষিত তথ্য নিরাপদ আছে। অনুগ্রহ করে আবার চেষ্টা করুন অথবা পেজটি রিলোড করুন।
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="w-full sm:w-auto min-h-[42px] px-4 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
            >
              আবার চেষ্টা করুন
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-sm font-medium text-white transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              <span>অ্যাপ রিলোড করুন</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
