export const EXPORT_FORMAT = {
  CSV: 'csv',
  KML: 'kml',
  JSON: 'json',
} as const;

export type ExportFormat = (typeof EXPORT_FORMAT)[keyof typeof EXPORT_FORMAT];

export const EXPORT_MODE = {
  CURRENT: 'current',
  ALL: 'all',
} as const;

export type ExportMode = (typeof EXPORT_MODE)[keyof typeof EXPORT_MODE];

// Runs inside google.com/maps, so it must stay self-contained: it is serialized with toString()
// into the bookmarklet and cannot reference imports or module scope.
// Reads the undocumented list payload Google embeds in window.APP_INITIALIZATION_STATE, so it can
// break whenever Google changes that layout. Approach from responsive-muse.com/google-maps-tools.
// "all" mode replays the Maps page's own entitylist requests (found through the Performance API,
// so their parameters are never hard-coded) with each list id swapped in.
function exportGoogleMapsList(format: string, mode: string) {
  type Place = {
    name: string;
    address: string;
    lat: number | null;
    lng: number | null;
    note: string;
    added: string;
    url: string;
  };
  type MapsList = { title: string; total: number; places: Place[] };

  if (
    !/^(www\.)?google\.[a-z.]+$/.test(location.hostname) ||
    !location.pathname.startsWith('/maps')
  ) {
    alert('Open Google Maps first: https://www.google.com/maps');
    return;
  }

  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:340px;background:#111318;color:#e6e8ee;font:14px/1.5 system-ui,sans-serif;border-radius:12px;padding:16px;box-shadow:0 8px 30px rgba(0,0,0,.4)';
  const message = document.createElement('p');
  message.style.cssText = 'margin:0 0 12px;white-space:pre-line';
  const row = document.createElement('div');
  row.style.cssText =
    'display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end';
  box.append(message, row);
  document.body.append(box);
  const setActions = (actions: [string, () => void][]) => {
    row.replaceChildren();
    actions.forEach(([label, onClick]) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.style.cssText =
        'font:600 14px system-ui,sans-serif;padding:8px 14px;border-radius:8px;cursor:pointer;background:none;color:#e6e8ee;border:1px solid #3a3f4b';
      button.onclick = onClick;
      row.append(button);
    });
  };
  const close = () => box.remove();

  const parsePayload = (text: string): unknown[] | null => {
    try {
      return JSON.parse(text.slice(text.indexOf('\n') + 1))[0];
    } catch {
      return null;
    }
  };

  const toList = (info: unknown[] | null): MapsList | null => {
    const items = Array.isArray(info?.[8]) ? (info[8] as unknown[][]) : [];
    const title = typeof info?.[4] === 'string' ? (info[4] as string) : '';
    if (!items.length || !title) return null;
    const places = items
      .map(item => {
        const place = (Array.isArray(item?.[1]) ? item[1] : []) as unknown[];
        const coords = (Array.isArray(place[5]) ? place[5] : []) as unknown[];
        const cidSource = Array.isArray(place[6]) ? place[6][1] : null;
        const cid = cidSource
          ? BigInt.asUintN(64, BigInt(cidSource as string)).toString()
          : '';
        const address = String(place[4] || '').trim();
        const name = String(
          item?.[2] || String(place[2] || '').split(',')[0] || '',
        ).trim();
        const added = Array.isArray(item?.[9]) ? item[9][0] : 0;
        return {
          name,
          address,
          lat: typeof coords[2] === 'number' ? coords[2] : null,
          lng: typeof coords[3] === 'number' ? coords[3] : null,
          note: String(item?.[3] || '').trim(),
          added:
            typeof added === 'number' && added
              ? new Date(added * 1000).toISOString().slice(0, 10)
              : '',
          url: cid
            ? `https://maps.google.com/?cid=${cid}`
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`,
        };
      })
      .filter(place => place.name);
    return {
      title,
      total: typeof info?.[12] === 'number' ? info[12] : places.length,
      places,
    };
  };

  const deliver = (lists: MapsList[]) => {
    const cell = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;
    const xml = (value: string) =>
      value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const withCoords = (list: MapsList) =>
      list.places.filter(place => place.lat !== null && place.lng !== null);

    let body: string;
    if (format === 'kml') {
      body = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<kml xmlns="http://www.opengis.net/kml/2.2"><Document>',
        ...lists.map(
          list =>
            `<Folder><name>${xml(list.title)}</name>` +
            withCoords(list)
              .map(
                place =>
                  `<Placemark><name>${xml(place.name)}</name>` +
                  `<description>${xml([place.address, place.note, place.url].filter(Boolean).join('\n'))}</description>` +
                  `<Point><coordinates>${place.lng},${place.lat},0</coordinates></Point></Placemark>`,
              )
              .join('') +
            '</Folder>',
        ),
        '</Document></kml>',
      ].join('\n');
    } else if (format === 'json') {
      body = JSON.stringify({ lists }, null, 2);
    } else {
      body = [
        'List,Name,Address,Latitude,Longitude,Note,Date added,Google Maps URL',
        ...lists.flatMap(list =>
          list.places.map(place =>
            [
              list.title,
              place.name,
              place.address,
              place.lat,
              place.lng,
              place.note,
              place.added,
              place.url,
            ]
              .map(cell)
              .join(','),
          ),
        ),
      ].join('\n');
    }

    const count = lists.reduce((sum, list) => sum + list.places.length, 0);
    const missing = lists.filter(list => list.total > list.places.length);
    const summary =
      `${lists.length} list${lists.length === 1 ? '' : 's'}, ${count} places.` +
      (missing.length
        ? `\nGoogle sent only part of: ${missing.map(list => list.title).join(', ')}.`
        : '');
    const fileName =
      lists.length === 1
        ? `google-maps-list-${lists[0].title.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60) || 'list'}.${format}`
        : `google-maps-lists.${format}`;
    message.textContent = summary;
    setActions([
      ['Close', close],
      [
        'Copy',
        () => {
          navigator.clipboard
            .writeText(body)
            .then(() => (message.textContent = `${summary}\nCopied.`))
            .catch(
              () =>
                (message.textContent = `${summary}\nClipboard blocked, use Download.`),
            );
        },
      ],
      [
        'Download',
        () => {
          const link = document.createElement('a');
          link.href = URL.createObjectURL(
            new Blob(
              [format === 'csv' ? String.fromCharCode(0xfeff) + body : body],
              {
                type: 'text/plain;charset=utf-8',
              },
            ),
          );
          link.download = fileName;
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 5000);
          message.textContent = `${summary}\nSaved as ${fileName}.`;
        },
      ],
    ]);
  };

  const exportCurrent = () => {
    let raw = '';
    const seek = (value: unknown) => {
      if (raw) return;
      if (typeof value === 'string') {
        if (value.startsWith(")]}'") && value.includes('placelists/list')) {
          raw = value;
        }
      } else if (value && typeof value === 'object') {
        Object.values(value).forEach(seek);
      }
    };
    seek(
      (window as unknown as Record<string, unknown>).APP_INITIALIZATION_STATE,
    );
    const list = toList(parsePayload(raw));
    // Opening a list from the Saved menu does not reload the page, so the embedded data can
    // belong to another list.
    const shown = document.title
      .replace(/\s*[-–]\s*Google Maps\s*$/, '')
      .trim();
    if (!list || (shown && shown !== 'Google Maps' && shown !== list.title)) {
      message.textContent =
        'No list data found. Reload (F5) with the list open and run again.';
      setActions([['Close', close]]);
      return;
    }
    deliver([list]);
  };

  // The Lists tab loads your lists through a batchexecute RPC whose request carries a token, so it
  // cannot be replayed. Instead hook fetch/XHR before the user clicks and keep the responses.
  const captured: string[] = [];
  const hook = () => {
    const originalFetch = window.fetch;
    const originalOpen = XMLHttpRequest.prototype.open;
    window.fetch = function (this: unknown, ...args: Parameters<typeof fetch>) {
      const promise = originalFetch.apply(this, args);
      const input = args[0];
      const url = typeof input === 'string' ? input : (input as Request).url;
      if (String(url).includes('batchexecute')) {
        promise
          .then(response => response.clone().text())
          .then(text => captured.push(text))
          .catch(() => undefined);
      }
      return promise;
    } as typeof fetch;
    XMLHttpRequest.prototype.open = function (
      this: XMLHttpRequest,
      ...args: unknown[]
    ) {
      if (String(args[1]).includes('batchexecute')) {
        this.addEventListener('load', () => captured.push(this.responseText));
      }
      return (originalOpen as (...a: unknown[]) => void).apply(this, args);
    } as typeof XMLHttpRequest.prototype.open;
    return () => {
      window.fetch = originalFetch;
      XMLHttpRequest.prototype.open = originalOpen;
    };
  };
  // A batchexecute body is chunks of JSON; each wrb.fr entry holds its payload as a JSON string.
  const batchPayloads = (text: string) =>
    text.split('\n').flatMap(line => {
      try {
        const chunk = JSON.parse(line);
        return (Array.isArray(chunk) ? chunk : []).flatMap(entry => {
          try {
            return entry?.[0] === 'wrb.fr' && typeof entry[2] === 'string'
              ? [JSON.parse(entry[2])]
              : [];
          } catch {
            return [];
          }
        });
      } catch {
        return [];
      }
    });

  const exportAllInner = async () => {
    let stopped = false;
    let deadline = Date.now() + 90000;
    setActions([
      ['Stop', () => (stopped = true)],
      ['Show debug now', () => (deadline = 0)],
    ]);

    // Every fetch/XHR the page made, minus the logging pings, so an unknown index endpoint shows up.
    const requestUrls = () =>
      performance
        .getEntriesByType('resource')
        .filter(entry =>
          ['fetch', 'xmlhttprequest'].includes(
            (entry as PerformanceResourceTiming).initiatorType,
          ),
        )
        .map(entry => entry.name)
        .filter(name => !name.includes('/log204'));
    // The index endpoint's name is unknown: any entitylist request other than a single list's.
    const findRequests = () => {
      const urls = requestUrls().filter(url => url.includes('entitylist'));
      return {
        indexUrl: [...urls]
          .reverse()
          .find(url => !/entitylist\/getlist\?/.test(url)),
        listTemplate: urls.find(url => /entitylist\/getlist\?/.test(url)),
      };
    };
    // Wait for the user to click Saved > Lists and open a list, in either order.
    while (
      !stopped &&
      Date.now() < deadline &&
      !(captured.length && findRequests().listTemplate)
    ) {
      const seen = findRequests();
      message.textContent =
        'Waiting for the page to load your lists. In Maps, click Saved > Lists' +
        `${captured.length ? ' (done)' : ''}, then open any one list` +
        `${seen.listTemplate ? ' (done)' : ''}.`;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    if (stopped) {
      close();
      return;
    }
    const { indexUrl, listTemplate } = findRequests();
    const fail = (reason: string, extra: unknown = null) => {
      const debug = JSON.stringify(
        { reason, urls: requestUrls(), extra },
        null,
        1,
      );
      message.textContent = `${reason}\nCopy debug info and send it to me if this keeps failing.`;
      setActions([
        ['Close', close],
        ['Copy debug info', () => void navigator.clipboard.writeText(debug)],
      ]);
    };
    if (!listTemplate) {
      fail('Timed out: no list was opened in Maps.');
      return;
    }
    // The page sometimes sends the pb parameter percent-encoded: "!" arrives as "%21".
    const ID_FIELD = /((?:!|%21)1s)([^!&%]+)/;
    const idOf = (url: string) => ID_FIELD.exec(url)?.[2];
    if (!idOf(listTemplate)) {
      fail('Could not find the list id in the list request.', listTemplate);
      return;
    }

    let indexText = '';
    if (indexUrl) {
      indexText = await fetch(indexUrl, { credentials: 'include' }).then(
        response => response.text(),
      );
    }
    // Without an index request the list index may ship inside the page's start-up data.
    let embeddedText = '';
    const seek = (value: unknown) => {
      if (embeddedText) return;
      if (typeof value === 'string') {
        if (value.startsWith(")]}'") && value.includes('entitylist')) {
          embeddedText = value;
        }
      } else if (value && typeof value === 'object') {
        Object.values(value).forEach(seek);
      }
    };
    seek(
      (window as unknown as Record<string, unknown>).APP_INITIALIZATION_STATE,
    );
    const sources = [
      parsePayload(indexText || embeddedText),
      ...captured.flatMap(batchPayloads),
    ];

    // The payload layout is undocumented: take every array holding a list-id-looking string (22 or
    // 30 characters, never a place id) in its first two slots, titled by the first short non-id
    // string next to it. Wrong candidates are dropped later when no list can be read for them.
    const ids = new Map<string, string>();
    const idPattern = /^[A-Za-z0-9_-]{20,32}$/;
    const isListId = (value: unknown): value is string =>
      typeof value === 'string' &&
      idPattern.test(value) &&
      !value.startsWith('ChIJ');
    const walk = (value: unknown) => {
      if (!Array.isArray(value)) return;
      const first = [value[0], value[1]].find(isListId);
      if (first && !ids.has(first)) {
        const title = value.find(
          item =>
            typeof item === 'string' &&
            item &&
            item.length < 80 &&
            !isListId(item),
        );
        ids.set(first, (title as string | undefined) ?? first);
      }
      value.forEach(walk);
    };
    sources.forEach(walk);
    const currentId = idOf(listTemplate) as string;
    if (!ids.has(currentId)) ids.set(currentId, 'Open list');
    if (ids.size === 1) {
      fail('Could only find the open list: no other list ids were found.', {
        indexUrl,
        batchexecute: captured.map(text => text.slice(0, 1500)),
      });
      return;
    }

    const lists: MapsList[] = [];
    const failed: string[] = [];
    const entries = [...ids.entries()];
    for (let i = 0; i < entries.length && !stopped; i++) {
      const [id, title] = entries[i];
      message.textContent = `Fetching list ${i + 1} of ${entries.length}: ${title}`;
      try {
        const url = listTemplate.replace(ID_FIELD, `$1${id}`);
        const text = await fetch(url, { credentials: 'include' }).then(
          response => response.text(),
        );
        const list = toList(parsePayload(text));
        if (list) lists.push(list);
        else failed.push(title);
      } catch {
        failed.push(title);
      }
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    if (!lists.length) {
      fail('No list could be read.', failed);
      return;
    }
    deliver(lists);
    if (failed.length) {
      message.textContent += `\nSkipped: ${failed.join(', ')}.`;
    }
  };

  const exportAll = async () => {
    const unhook = hook();
    try {
      await exportAllInner();
    } finally {
      unhook();
    }
  };

  if (mode === 'all') void exportAll();
  else exportCurrent();
}

export const getExportScript = (format: ExportFormat, mode: ExportMode) =>
  `(${exportGoogleMapsList.toString()})(${JSON.stringify(format)},${JSON.stringify(mode)});`;

export const getBookmarklet = (format: ExportFormat, mode: ExportMode) =>
  `javascript:${encodeURIComponent(getExportScript(format, mode))}`;
