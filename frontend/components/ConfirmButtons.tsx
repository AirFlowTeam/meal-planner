'use client';

import { useState } from 'react';

interface Props {
  onConfirm: () => void;
  onReject: (feedback: string) => void;
  rejectMode: boolean;
  onToggleReject: () => void;
}

export default function ConfirmButtons({ onConfirm, onReject, rejectMode, onToggleReject }: Props) {
  const [feedback, setFeedback] = useState('');

  function handleRejectSubmit() {
    if (!feedback.trim()) return;
    onReject(feedback.trim());
    setFeedback('');
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex gap-3">
        <button
          onClick={onConfirm}
          className="flex-1 inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold py-3.5 rounded-xl transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          Подтвердить план
        </button>
        <button
          onClick={onToggleReject}
          className={`flex-1 font-semibold py-3.5 rounded-xl transition-colors ${
            rejectMode
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          Изменить план
        </button>
      </div>

      {rejectMode && (
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 space-y-3">
          <p className="text-sm font-semibold text-gray-700">
            Что нужно изменить?
          </p>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={3}
            placeholder="Например: слишком много мяса, добавь больше овощей, убери лактозу..."
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
          />
          <button
            onClick={handleRejectSubmit}
            disabled={!feedback.trim()}
            className="w-full bg-primary hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
          >
            Перегенерировать план
          </button>
        </div>
      )}
    </div>
  );
}
