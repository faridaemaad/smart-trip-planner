import { http, HttpResponse, delay } from 'msw';

// These switches are changed from the "Dev tools" panel in the app.
export const mockSettings = {
  latency: 700, // fake network delay in milliseconds
  fail500: false, // when true, every request fails with HTTP 500
  conflict409: false, // when true, edits/moves fail with HTTP 409 (version conflict)
  offline: false, // when true, the app behaves as if there is no internet
};

const CONFLICT_OPS = ['UPDATE_ACTIVITY', 'MOVE_ACTIVITY'];

export const handlers = [
  http.post('/api/sync', async ({ request }) => {
    const mutation = await request.json();
    await delay(mockSettings.latency);

    if (mockSettings.fail500) {
      return HttpResponse.json({ message: 'Simulated server error' }, { status: 500 });
    }

    // Pretend someone else already changed this card on the server.
    if (
      mockSettings.conflict409 &&
      !mutation.force && // "Keep my version" re-sends with force = true (Last-Write-Wins)
      CONFLICT_OPS.includes(mutation.op) &&
      mutation.before
    ) {
      const original = mutation.before;
      return HttpResponse.json(
        {
          message: 'Version conflict',
          serverVersion: {
            ...original,
            title: `${original.title} (edited on server)`,
            cost: original.cost + 50,
            version: original.version + 1,
            lastModifiedAt: new Date().toISOString(),
          },
        },
        { status: 409 },
      );
    }

    return HttpResponse.json({ ok: true });
  }),
];
