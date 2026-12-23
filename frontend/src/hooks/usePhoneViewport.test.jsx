import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import usePhoneViewport from './usePhoneViewport';

vi.mock('./usePhoneLayout', () => ({ default: () => true }));

function Editor() {
  usePhoneViewport();
  return <textarea aria-label="评论" />;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { height: 400, offsetTop: 0, scale: 1 }));
  vi.stubGlobal('scrollBy', vi.fn());
  render(<Editor />);
  const field = screen.getByRole('textbox');
  field.getBoundingClientRect = () => ({ top: 460, bottom: 540, height: 80 });
  field.focus();
  vi.advanceTimersByTime(32);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('reveals an obscured field once and leaves subsequent scrolling alone', () => {
  vi.advanceTimersByTime(400);
  expect(window.scrollBy).toHaveBeenCalledTimes(1);
  window.visualViewport.dispatchEvent(new Event('scroll'));
  window.visualViewport.dispatchEvent(new Event('resize'));
  vi.advanceTimersByTime(400);
  expect(window.scrollBy).toHaveBeenCalledTimes(1);
});

it('cancels pending positioning when a swipe starts during keyboard animation', () => {
  document.dispatchEvent(new Event('touchmove'));
  window.visualViewport.dispatchEvent(new Event('resize'));
  vi.advanceTimersByTime(400);
  expect(window.scrollBy).not.toHaveBeenCalled();
  expect(document.documentElement).toHaveClass('phone-editing');
  screen.getByRole('textbox').blur();
  vi.advanceTimersByTime(32);
  expect(document.documentElement).not.toHaveClass('phone-editing');
});

it('keeps navigation hidden through viewport changes until the field loses focus', () => {
  const root = document.documentElement;
  for (const height of [400, 450, window.innerHeight, 410]) {
    window.visualViewport.height = height;
    window.visualViewport.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(32);
    expect(root).toHaveClass('phone-editing');
    expect(root.style.getPropertyValue('--visible-height')).toBe('');
  }
  screen.getByRole('textbox').blur();
  vi.advanceTimersByTime(32);
  expect(root).not.toHaveClass('phone-editing');
});
