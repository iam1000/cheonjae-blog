// ==============================================================================
// 파일명: src/components/theme-provider.tsx
// 목적: 리액트 앱 전체에 라이트/다크 모드 상태를 제공하는 Provider 컴포넌트
// 설명: 로컬스토리지에 저장된 사용자의 테마 설정을 기억하고 html 태그에 'dark' 클래스를 부여합니다.
// ==============================================================================

'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // 1. 브라우저 로컬 스토리지 또는 OS 기본 테마 확인
    const savedTheme = localStorage.getItem('theme') as Theme | null;
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    setTheme(initialTheme);

    // 2. HTML 태그에 dark 클래스 적용
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);

    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // 마운트되기 전에는 아무것도 렌더링하지 않거나 기본 구조를 유지하여 깜빡임 방지
  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * 테마 상태와 토글 함수를 편리하게 가져다 쓰는 커스텀 훅
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme은 반드시 ThemeProvider 내부에서 사용되어야 합니다.');
  }
  return context;
}
