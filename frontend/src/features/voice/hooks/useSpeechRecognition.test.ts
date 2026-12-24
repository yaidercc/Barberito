import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeRecognition, installSpeech } from '@/test/speech';
import { useSpeechRecognition } from './useSpeechRecognition';

const onPhrase = vi.fn();
const onProblem = vi.fn();
const listen = () => renderHook(() => useSpeechRecognition({ onPhrase, onProblem }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  installSpeech();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useSpeechRecognition', () => {
  it('escucha en español de Colombia y muestra lo que va entendiendo', () => {
    const { result } = listen();
    expect(FakeRecognition.last).toMatchObject({ lang: 'es-CO', interimResults: true });
    FakeRecognition.last.hear('agéndame a');
    expect(result.current.transcript).toBe('agéndame a');
    FakeRecognition.last.hear('agéndame a Juan', ' mañana');
    expect(result.current.transcript).toBe('agéndame a Juan mañana');
    expect(onPhrase).not.toHaveBeenCalled();
  });

  it('enciende el micrófono una sola vez, aunque React monte dos veces en desarrollo', () => {
    renderHook(() => useSpeechRecognition({ onPhrase, onProblem }), { reactStrictMode: true });
    act(() => vi.advanceTimersByTime(10));
    expect(FakeRecognition.starts).toBe(1);
    expect(onProblem).not.toHaveBeenCalled();
  });

  it('al callarse entrega la frase, una sola vez', () => {
    listen();
    FakeRecognition.last.hear('Juan a las 4');
    FakeRecognition.last.end();
    FakeRecognition.last.end();
    expect(onPhrase).toHaveBeenCalledExactlyOnceWith('Juan a las 4');
    expect(onProblem).not.toHaveBeenCalled();
  });

  it('"Listo" entrega lo que se alcanzó a entender', () => {
    const { result } = listen();
    FakeRecognition.last.hear('Juan a las 4');
    act(() => result.current.stop());
    expect(onPhrase).toHaveBeenCalledExactlyOnceWith('Juan a las 4');
  });

  it('avisa a los 8 segundos sin palabras, y apaga el micrófono', () => {
    listen();
    act(() => vi.advanceTimersByTime(7_999));
    expect(onProblem).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onProblem).toHaveBeenCalledExactlyOnceWith('silence');
    expect(FakeRecognition.last.abort).toHaveBeenCalled();
  });

  it('con palabras, no corta a los 8 segundos', () => {
    listen();
    FakeRecognition.last.hear('Juan');
    act(() => vi.advanceTimersByTime(20_000));
    expect(onProblem).not.toHaveBeenCalled();
  });

  it.each([
    ['no-speech', 'silence'],
    ['not-allowed', 'permission'],
    ['network', 'network'],
    ['service-not-allowed', 'unavailable'],
    ['audio-capture', 'unavailable'],
    ['language-not-supported', 'unavailable'],
  ])('el error %s se explica como %s', (error, problem) => {
    listen();
    FakeRecognition.last.fail(error);
    FakeRecognition.last.end();
    expect(onProblem).toHaveBeenCalledExactlyOnceWith(problem);
  });

  it('al cerrar apaga el micrófono y no avisa nada', () => {
    const { unmount } = listen();
    const recognition = FakeRecognition.last;
    recognition.hear('Juan');
    unmount();
    recognition.end();
    expect(recognition.abort).toHaveBeenCalled();
    expect(onPhrase).not.toHaveBeenCalled();
    expect(onProblem).not.toHaveBeenCalled();
  });
});
