/// <reference types="@types/jest" />

import Daily, { DailyCall } from '@daily-co/daily-js';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';

import { DailyProvider } from '../../src/DailyProvider';
import {
  getPropertyParam,
  participantPropertyPathsState,
  participantPropertyState,
  useParticipantProperty,
} from '../../src/hooks/useParticipantProperty';

jest.mock('../../src/DailyDevices', () => ({
  ...jest.requireActual('../../src/DailyDevices'),
  DailyDevices: (({ children }) => (
    <>{children}</>
  )) as React.FC<React.PropsWithChildren>,
}));
jest.mock('../../src/DailyLiveStreaming', () => ({
  ...jest.requireActual('../../src/DailyLiveStreaming'),
  DailyLiveStreaming: (({ children }) => (
    <>{children}</>
  )) as React.FC<React.PropsWithChildren>,
}));
jest.mock('../../src/DailyRecordings', () => ({
  ...jest.requireActual('../../src/DailyRecordings'),
  DailyRecordings: (({ children }) => (
    <>{children}</>
  )) as React.FC<React.PropsWithChildren>,
}));
jest.mock('../../src/DailyRoom', () => ({
  ...jest.requireActual('../../src/DailyRoom'),
  DailyRoom: (({ children }) => (
    <>{children}</>
  )) as React.FC<React.PropsWithChildren>,
}));

const createWrapper =
  (
    callObject: DailyCall = Daily.createCallObject()
  ): React.FC<React.PropsWithChildren> =>
  ({ children }) =>
    <DailyProvider callObject={callObject}>{children}</DailyProvider>;

describe('useParticipantProperty', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it('returns participant property identified by given session_id and the property field', async () => {
    const daily = Daily.createCallObject();
    const { result } = renderHook(
      () =>
        useParticipantProperty('a', ['tracks.audio.subscribed', 'user_name']),
      {
        wrapper: createWrapper(daily),
      }
    );
    const participant = {
      session_id: 'a',
      user_name: 'Alpha',
      tracks: {
        audio: {
          subscribed: true,
          state: 'playable',
        },
        video: {
          subscribed: true,
          state: 'playable',
        },
        screenAudio: {
          subscribed: true,
          state: 'playable',
        },
        screenVideo: {
          subscribed: true,
          state: 'playable',
        },
      },
    };
    act(() => {
      // @ts-ignore
      daily.emit('participant-joined', {
        action: 'participant-joined',
        participant,
      });
    });
    await waitFor(() => {
      expect(result.current).toEqual([true, 'Alpha']);
    });
  });
  it.each(['left-meeting', 'call-instance-destroyed'] as const)(
    'removes participant property atoms on %s',
    async (event) => {
      const daily = Daily.createCallObject();
      const { result } = renderHook(
        () => useParticipantProperty('a', 'user_name'),
        {
          wrapper: createWrapper(daily),
        }
      );
      act(() => {
        // @ts-ignore
        daily.emit('participant-joined', {
          action: 'participant-joined',
          participant: { session_id: 'a', user_name: 'Alpha' },
        });
      });
      await waitFor(() => {
        expect(result.current).toEqual('Alpha');
      });

      const removeProperty = jest.spyOn(participantPropertyState, 'remove');
      const removePaths = jest.spyOn(participantPropertyPathsState, 'remove');
      act(() => {
        // @ts-ignore
        daily.emit(event, { action: event });
      });
      await waitFor(() => {
        expect(removePaths).toHaveBeenCalledWith('a');
      });
      expect(removeProperty).toHaveBeenCalledWith(
        getPropertyParam('a', 'user_name')
      );
      removeProperty.mockRestore();
      removePaths.mockRestore();
    }
  );
});
