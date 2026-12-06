// Detekce šipek z rozdílu snímků. Pracuje nad výřezem obrazu (canvas cw x ch),
// pro každý pixel zná souřadnice na terči (bx, by v mm).
export class Detector {
  constructor() {
    this.sens = 0.5;
    this.tipExtend = 0; // mm navíc za nalezený konec šipky (doladí se z oprav: cal.tipAdj)
    this.stableFrames = 3;
    this.shiftR = 1; // pohyb: po vyrovnání posunu celého obrazu ještě tolerance ±1 px (dírky elektronického terče, rozmazání)
    this.maskR = 0; // maska změn pro šipku: jen vyrovnání posunu, bez tolerance (tenký dřík by jinak zmizel)
  }

  get T() { return Math.round(16 + (1 - this.sens) * 34); }

  // map(i, j) -> [bx, by] pro střed pixelu výřezu; foot = poloha kamery promítnutá na rovinu terče (mm) nebo null
  configure(cw, ch, map, foot) {
    this.cw = cw; this.ch = ch; this.n = cw * ch; this.foot = foot;
    const n = this.n;
    this.bx = new Float32Array(n); this.by = new Float32Array(n);
    const roi = [], roiSub = [];
    let boardPix = 0;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const k = j * cw + i;
      const [x, y] = map(i + 0.5, j + 0.5);
      this.bx[k] = x; this.by[k] = y;
      const r = Math.hypot(x, y);
      if (!(r < 240)) continue;
      roi.push(k);
      if ((i & 1) === 0 && (j & 1) === 0) roiSub.push(k);
      if (r < 170) boardPix++;
    }
    this.roi = Int32Array.from(roi);
    const shp = [], step = Math.max(1, Math.round(roi.length / 2500));
    for (let k = 0; k < roi.length; k += step) { const i = roi[k], x = i % cw, y = (i - x) / cw; if (x >= 8 && y >= 8 && x < cw - 8 && y < ch - 8) shp.push(i); }
    this.shPts = Int32Array.from(shp);
    this.roiSub = Int32Array.from(roiSub);
    this.boardPix = Math.max(1, boardPix);
    this.mask = new Uint8Array(n);
    this.grp = new Uint8Array(n);
    this.tmp = new Uint8Array(n);
    this.lab = new Int32Array(n);
    this.noise = new Float32Array(n); this.noiseTick = 0; // jak moc každý pixel sám od sebe bliká (textura, šum kamery)
    this.minArea = Math.max(15, Math.round(this.boardPix * 0.0012));
    this.motionMin = Math.max(6, Math.round(this.roiSub.length * 0.0008));
    this.reset();
  }

  reset() {
    this.ref = null; this.prev = null; this.empty = null;
    this.stable = 0; this.sawMotion = false; this.lastEv = null; this.lastDebug = null;
  }

  // nastaví současný snímek jako prázdný terč
  markEmpty() { this.wantEmpty = true; }

  // rozdíl pixelu proti základu, který snese posun obrazu o pár px (stabilizace iPhonu, lehký dotyk telefonu):
  // bere nejmenší rozdíl proti okolí ±R px v základu – jemná textura (dírky elektronického terče) pak nesvítí jako změna,
  // šipka (nový předmět) ano
  tdiff(px, base, i, o0, o1, o2, R, sx = 0, sy = 0) {
    const cw = this.cw, ch = this.ch, x0 = i % cw, y0 = (i - x0) / cw, p = i * 4, x = x0 + sx, y = y0 + sy;
    const r = px[p] - o0, g = px[p + 1] - o1, b = px[p + 2] - o2;
    let best = 1e9;
    for (let dy = -R; dy <= R; dy++) {
      const yy = y + dy; if (yy < 0 || yy >= ch) continue;
      for (let dx = -R; dx <= R; dx++) {
        const xx = x + dx; if (xx < 0 || xx >= cw) continue;
        const q = (yy * cw + xx) * 4;
        let d = Math.abs(r - base[q]); const d1 = Math.abs(g - base[q + 1]), d2 = Math.abs(b - base[q + 2]);
        if (d1 > d) d = d1; if (d2 > d) d = d2;
        if (d < best) { best = d; if (best === 0) return 0; }
      }
    }
    return best === 1e9 ? 0 : best; // mimo obraz po posunu = nic nevíme, nebrat jako změnu
  }

  // posun celého obrazu proti základu (px výřezu): kde v base leží to, co je teď v bodě (x, y) → (x + sx, y + sy)
  estShift(px, base, o0, o1, o2) {
    const S = 6, pts = this.shPts, cw = this.cw;
    if (!pts || !pts.length) return [0, 0];
    let best = Infinity, bx = 0, by = 0;
    const err = (sx, sy) => {
      let e = 0; const off = sy * cw + sx;
      for (let k = 0; k < pts.length; k++) {
        const i = pts[k], p = i * 4, q = (i + off) * 4;
        e += Math.abs(px[p] - base[q] - o0) + Math.abs(px[p + 1] - base[q + 1] - o1) + Math.abs(px[p + 2] - base[q + 2] - o2);
        if (e >= best) return e;
      }
      return e;
    };
    // nejdřív bez posunu (nejčastější), pak hrubě po 2 px, nakonec doladit ±1
    const e0 = err(0, 0); best = e0;
    for (let sy = -S; sy <= S; sy += 2) for (let sx = -S; sx <= S; sx += 2) { if (!sx && !sy) continue; const e = err(sx, sy); if (e < best) { best = e; bx = sx; by = sy; } }
    const cx = bx, cy = by;
    for (let sy = cy - 1; sy <= cy + 1; sy++) for (let sx = cx - 1; sx <= cx + 1; sx++) { if (sx === cx && sy === cy) continue; const e = err(sx, sy); if (e < best) { best = e; bx = sx; by = sy; } }
    // posun brát jen když opravdu pomůže (jinak by šipka v obraze mohla „posunout“ i nehybný obraz)
    return best < 0.8 * e0 ? [bx, by] : [0, 0];
  }

  meanRGB(img) {
    let r = 0, g = 0, b = 0;
    const s = this.roiSub;
    for (let k = 0; k < s.length; k++) { const p = s[k] * 4; r += img[p]; g += img[p + 1]; b += img[p + 2]; }
    const n = s.length || 1;
    return [r / n, g / n, b / n];
  }

  process(px) {
    if (!this.ref) {
      this.ref = px.slice(); this.prev = px.slice(); this.empty = px.slice();
      this.refMean = this.prevMean = this.emptyMean = this.meanRGB(px);
      return null;
    }
    const T = this.T, m = this.meanRGB(px);
    const o0 = m[0] - this.prevMean[0], o1 = m[1] - this.prevMean[1], o2 = m[2] - this.prevMean[2];
    let moving = 0;
    const s = this.roiSub, prev = this.prev, R = this.shiftR;
    const [sx, sy] = R ? this.estShift(px, prev, o0, o1, o2) : [0, 0];
    this.frameShift = [sx, sy];
    for (let k = 0; k < s.length; k++) {
      const p = s[k] * 4;
      const d = Math.max(Math.abs(px[p] - prev[p] - o0), Math.abs(px[p + 1] - prev[p + 1] - o1), Math.abs(px[p + 2] - prev[p + 2] - o2));
      if ((d > T || sx || sy) && (!R ? d > T : this.tdiff(px, prev, s[k], o0, o1, o2, R, sx, sy) > T)) moving++;
    }
    this.prev.set(px); this.prevMean = m;
    this.motion = moving;
    if (this.wantEmpty) {
      this.wantEmpty = false;
      this.ref.set(px); this.empty.set(px); this.refMean = this.emptyMean = m; this.nonEmpty = false;
      return null;
    }
    // klidný snímek bez posunu: naučit se, které pixely blikají samy (dírkovaná textura, aliasing) – mají pak vyšší práh
    if (moving <= this.motionMin / 3 && !sx && !sy && (++this.noiseTick & 1)) {
      const roi = this.roi, nz = this.noise, pv = this.prevFull;
      if (pv) for (let k = 0; k < roi.length; k++) {
        const i = roi[k], p = i * 4;
        const d = Math.max(Math.abs(px[p] - pv[p] - o0), Math.abs(px[p + 1] - pv[p + 1] - o1), Math.abs(px[p + 2] - pv[p + 2] - o2));
        nz[i] = d > nz[i] ? Math.min(25, 0.7 * nz[i] + 0.3 * d) : nz[i] * 0.97;
      }
    }
    if (!this.prevFull) this.prevFull = px.slice(); else this.prevFull.set(px);
    if (moving > this.motionMin) { this.stable = 0; this.sawMotion = true; this.mFrames = (this.mFrames || 0) + 1; this.mPeak = Math.max(this.mPeak || 0, moving); return null; }
    // rychlý dopad šipky často nedá dost „pohybu“ mezi dvěma snímky (šipka je v obraze malá a let trvá jeden snímek);
    // proto se hlídá i rozdíl proti klidovému stavu: když najednou vyskočí, bere se to jako pohyb a vyhodnotí se –
    // jinak by šipku za pár vteřin tiše převzalo pravidelné přenastavení klidového stavu a „zmizela“ by
    if (!this.sawMotion) {
      const ref = this.ref, rm = this.refMean, r0 = m[0] - rm[0], r1 = m[1] - rm[1], r2 = m[2] - rm[2];
      const [rx, ry] = this.shiftR ? this.estShift(px, ref, r0, r1, r2) : [0, 0];
      let cr = 0;
      for (let k = 0; k < s.length; k++) {
        const i = s[k], p = i * 4, Tp = T + Math.max(0, this.noise[i] - 6);
        const d = Math.max(Math.abs(px[p] - ref[p] - r0), Math.abs(px[p + 1] - ref[p + 1] - r1), Math.abs(px[p + 2] - ref[p + 2] - r2));
        if ((d > Tp || rx || ry) && this.tdiff(px, ref, i, r0, r1, r2, 1, rx, ry) > Tp) cr++;
      }
      const base = this.refBase || 0;
      this.refCnt = cr;
      if (cr > base + Math.max(12, this.motionMin * 0.5)) { this.stable = 0; this.sawMotion = true; this.mFrames = (this.mFrames || 0) + 1; this.refBase = cr; return null; }
      this.refBase = base * 0.9 + cr * 0.1; // pomalé změny (světlo) se vstřebají
    }
    this.stable++;
    if (this.sawMotion && this.stable >= this.stableFrames) {
      this.sawMotion = false;
      const burst = { frames: this.mFrames || 0, peak: this.mPeak || 0 }; this.mFrames = 0; this.mPeak = 0;
      const before = this.ref.slice();
      let ev = this.analyze(px, m, true);
      // odražená šipka: krátký malý pohyb v terči (jen let šipky), po kterém se terč nezměnil
      // (i nezabodnutá šipka nebo let vedle terče): krátký pohyb, který nebyl ruka (ta je velká a dlouhá), a v terči nic nového
      const ldb = this.lastDebug, bigB = ldb && ldb.big && ldb.big.length ? ldb.big[0] : 0;
      if (!ev && ldb && (ldb.comps === 0 || bigB < 2 * this.minArea) && burst.frames <= 6 && burst.peak >= 2 * this.motionMin && burst.peak < 0.06 * this.roiSub.length) ev = { type: 'bounce' };
      // pro ladění: obraz před pohybem a co z něj vyšlo (aplikace uloží, když nevznikla šipka)
      const ld = this.lastDebug || {};
      this.lastBurst = { ev, before, after: px.slice(), info: { comps: ld.comps, total: ld.total, why: ld.why, big: ld.big, frames: burst.frames, peak: burst.peak, T: this.T, minArea: this.minArea, boardPix: this.boardPix, motionMin: this.motionMin } };
      return ev;
    }
    if (!this.sawMotion && this.stable % 40 === 0) return this.analyze(px, m, false);
    return null;
  }

  // velikost největšího souvislého kusu v masce (8-okolí); maska se při tom vynuluje
  biggestBlob(mask) {
    const cw = this.cw, ch = mask.length / cw, stack = [];
    let best = 0;
    for (const i of this.roi) {
      if (!mask[i]) continue;
      mask[i] = 0; stack.push(i); let n = 0;
      while (stack.length) {
        const q = stack.pop(); n++;
        const x = q % cw, y = (q / cw) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
          const r = ny * cw + nx;
          if (mask[r]) { mask[r] = 0; stack.push(r); }
        }
      }
      if (n > best) best = n;
    }
    return best;
  }

  diffMask(px, base, baseMean, m, T, out, forceR = 0) {
    const o0 = m[0] - baseMean[0], o1 = m[1] - baseMean[1], o2 = m[2] - baseMean[2];
    out.fill(0);
    const [sx, sy] = this.shiftR ? this.estShift(px, base, o0, o1, o2) : [0, 0];
    // po posunu obrazu (dotyk telefonu, stabilizace) tolerance ±1 px, jinak přesně (tenký dřík šipky)
    const roi = this.roi, R = Math.max(forceR, (sx || sy) ? Math.max(1, this.maskR) : this.maskR);
    this.sh = [sx, sy];
    let cnt = 0;
    for (let k = 0; k < roi.length; k++) {
      const i = roi[k], p = i * 4;
      const d = Math.max(Math.abs(px[p] - base[p] - o0), Math.abs(px[p + 1] - base[p + 1] - o1), Math.abs(px[p + 2] - base[p + 2] - o2));
      const Tp = T + Math.max(0, this.noise[i] - 6);
      if ((d > Tp || sx || sy) && (!R && !sx && !sy ? d > Tp : this.tdiff(px, base, i, o0, o1, o2, R, sx, sy) > Tp)) { out[i] = 1; cnt++; }
    }
    return cnt;
  }

  analyze(px, m, hadMotion) {
    const T = this.T, cw = this.cw, ch = this.ch, n = this.n;
    const mask = this.mask, grp = this.grp, tmp = this.tmp, lab = this.lab;
    this.diffMask(px, this.ref, this.refMean, m, T, mask);
    // odstranit osamocené pixely (tenké čáry zůstanou)
    tmp.set(mask);
    for (let j = 1; j < ch - 1; j++) for (let i = 1; i < cw - 1; i++) {
      const k = j * cw + i;
      if (!tmp[k]) continue;
      const nb = tmp[k - 1] + tmp[k + 1] + tmp[k - cw] + tmp[k + cw] + tmp[k - cw - 1] + tmp[k - cw + 1] + tmp[k + cw - 1] + tmp[k + cw + 1];
      if (nb < 2) mask[k] = 0;
    }
    // seskupení: dilatace 2x
    grp.set(mask);
    for (let it = 0; it < 2; it++) {
      tmp.set(grp);
      for (let j = 1; j < ch - 1; j++) for (let i = 1; i < cw - 1; i++) {
        const k = j * cw + i;
        if (tmp[k]) continue;
        if (tmp[k - 1] | tmp[k + 1] | tmp[k - cw] | tmp[k + cw] | tmp[k - cw - 1] | tmp[k - cw + 1] | tmp[k + cw - 1] | tmp[k + cw + 1]) grp[k] = 1;
      }
    }
    // komponenty
    lab.fill(0);
    const comps = [];
    const stack = [];
    let L = 0;
    for (let k = 0; k < n; k++) {
      if (!grp[k] || lab[k]) continue;
      L++;
      const pix = [];
      stack.push(k); lab[k] = L;
      while (stack.length) {
        const q = stack.pop();
        if (mask[q]) pix.push(q);
        const qi = q % cw, qj = (q - qi) / cw;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ni = qi + di, nj = qj + dj;
          if (ni < 0 || nj < 0 || ni >= cw || nj >= ch) continue;
          const r = nj * cw + ni;
          if (grp[r] && !lab[r]) { lab[r] = L; stack.push(r); }
        }
      }
      if (pix.length) comps.push(pix);
    }
    const sig = comps.filter(c => c.length >= this.minArea).sort((a, b) => b.length - a.length);
    const total = sig.reduce((s, c) => s + c.length, 0);
    let ev = null;
    // vytažení napřímo: po pohybu terč zase vypadá jako prázdný (s tolerancí posunu a blikání textury) → vytaženo,
    // i když se změna proti minulému snímku nepodobá prázdnému terči pixel po pixelu (stará cesta níž to na dírkovaném terči nepoznala)
    if (hadMotion && this.nonEmpty && sig.length) {
      const sh0 = this.sh, ed = this.diffMask(px, this.empty, this.emptyMean, m, T, tmp, 1); this.sh = sh0;
      if (ed / this.roi.length < 0.015 && this.biggestBlob(tmp) < 2 * this.minArea) ev = { type: 'takeout', removal: true };
    }
    if (!ev && sig.length) {
      // vytažení? změněné pixely teď odpovídají prázdnému terči
      const e = this.empty, em = this.emptyMean;
      const o0 = m[0] - em[0], o1 = m[1] - em[1], o2 = m[2] - em[2];
      let match = 0, cnt = 0;
      const [ex, ey] = this.shiftR ? this.estShift(px, e, o0, o1, o2) : [0, 0];
      for (const c of sig) for (let t = 0; t < c.length; t += 2) {
        const p = c[t] * 4; cnt++;
        const d = Math.max(Math.abs(px[p] - e[p] - o0), Math.abs(px[p + 1] - e[p + 1] - o1), Math.abs(px[p + 2] - e[p + 2] - o2));
        if ((d <= T && !ex && !ey) || ((ex || ey) && this.tdiff(px, e, c[t], o0, o1, o2, 1, ex, ey) <= T)) match++;
      }
      const removal = cnt > 0 && match / cnt > 0.6;
      if (removal) {
        if (hadMotion) {
          const ed = this.diffMask(px, e, em, m, T, tmp);
          // vytaženo je jen tehdy, když proti prázdnému terči nezůstal žádný souvislý kus velikosti šipky
          ev = { type: ed / this.roi.length < 0.012 && this.biggestBlob(tmp) < this.minArea ? 'takeout' : 'change', removal: true };
        }
      } else if (hadMotion && total < 0.15 * this.boardPix && sig[0].length >= 0.45 * total) {
        // šipka jen po pohybu: bez pohybu jde o pomalou změnu světla/expozice, ta se jen tiše vezme jako nový stav
        // šipka se může rozpadnout (tmavý dřík na tmavém poli) – přidat kusy ležící na stejné přímce
        const small = comps.filter(c => c.length >= Math.max(6, this.minArea / 5));
        ev = this.dartFrom(this.collinear(small, sig[0]), px);
      } else if (hadMotion && total > 0.02 * this.boardPix) {
        ev = { type: 'change' };
      }
    }
    this.ref.set(px); this.refMean = m; this.refBase = 0;
    if (ev && ev.type === 'takeout') { this.empty.set(px); this.emptyMean = m; this.nonEmpty = false; }
    else if (ev && (ev.type === 'dart' || ev.type === 'change')) this.nonEmpty = true;
    const why = ev ? ev.type + (ev.why ? ':' + ev.why : '') : !sig.length ? 'žádná změna nad prahem' : !hadMotion ? 'bez pohybu' : total >= 0.15 * this.boardPix ? 'změna moc velká' : sig[0].length < 0.45 * total ? 'změna roztříštěná' : 'malá změna';
    this.lastDebug = { comps: sig.length, total, ev, why, big: sig.slice(0, 5).map(c => c.length) };
    if (ev) this.lastEv = ev;
    return ev;
  }

  collinear(comps, main) {
    const cw = this.cw;
    const pca = (pix) => {
      let mx = 0, my = 0;
      for (const k of pix) { mx += k % cw; my += (k / cw) | 0; }
      mx /= pix.length; my /= pix.length;
      let sxx = 0, sxy = 0, syy = 0;
      for (const k of pix) { const x = k % cw - mx, y = ((k / cw) | 0) - my; sxx += x * x; sxy += x * y; syy += y * y; }
      const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
      return { mx, my, ux: Math.cos(th), uy: Math.sin(th) };
    };
    // vlastnosti každého kusu: střed, osa, protáhlost, délka
    const info = new Map();
    const inf = c => {
      if (info.has(c)) return info.get(c);
      const a = pca(c);
      let t0 = Infinity, t1 = -Infinity, w = 0;
      for (const k of c) {
        const dx = k % cw - a.mx, dy = ((k / cw) | 0) - a.my;
        const t = dx * a.ux + dy * a.uy; t0 = Math.min(t0, t); t1 = Math.max(t1, t);
        w += Math.abs(-dx * a.uy + dy * a.ux);
      }
      w = w / c.length;
      const r = { ...a, span: t1 - t0, elong: (t1 - t0) / Math.max(1, 4 * w) };
      info.set(c, r); return r;
    };
    // c leží na prodloužené ose protáhlého kusu s?
    const onAxis = (s, c) => {
      const a = inf(s), b = inf(c);
      if (a.elong < 1.8 || a.span < 8) return false;
      const dx = b.mx - a.mx, dy = b.my - a.my;
      const along = Math.abs(dx * a.ux + dy * a.uy), perp = Math.abs(-dx * a.uy + dy * a.ux);
      return perp < 6 + 0.12 * along && along < a.span * 0.5 + Math.max(a.span * 1.5, 40);
    };
    const set = [main];
    let added = true;
    while (added) {
      added = false;
      for (const c of comps) {
        if (set.includes(c)) continue;
        if (set.some(s => onAxis(s, c) || onAxis(c, s))) { set.push(c); added = true; }
      }
    }
    return [].concat(...set);
  }

  dartFrom(pix, px) {
    const cw = this.cw, bx = this.bx, by = this.by;
    let mx = 0, my = 0;
    for (const k of pix) { mx += k % cw; my += (k / cw) | 0; }
    mx /= pix.length; my /= pix.length;
    let sxx = 0, sxy = 0, syy = 0;
    for (const k of pix) { const x = k % cw - mx, y = ((k / cw) | 0) - my; sxx += x * x; sxy += x * y; syy += y * y; }
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    // velká kulatá skvrna (ruka, stín, odlesk) není šipka – šipka je z boku protáhlá
    const tr = sxx + syy, dt = Math.sqrt(Math.max(0, (sxx - syy) ** 2 + 4 * sxy * sxy)), l1 = (tr + dt) / 2, l2 = Math.max(1e-6, (tr - dt) / 2);
    if (pix.length > 0.02 * this.boardPix && Math.sqrt(l1 / l2) < 1.6) return { type: 'change', why: 'kulatá skvrna' };
    const ux = Math.cos(th), uy = Math.sin(th);
    let tmin = Infinity, tmax = -Infinity;
    const ts = new Float32Array(pix.length);
    pix.forEach((k, i) => { const t = (k % cw - mx) * ux + (((k / cw) | 0) - my) * uy; ts[i] = t; if (t < tmin) tmin = t; if (t > tmax) tmax = t; });
    const len = tmax - tmin;
    const band = Math.max(2, 0.05 * len);
    const endAvg = (side) => {
      let sx = 0, sy = 0, c = 0;
      pix.forEach((k, i) => { if (side > 0 ? ts[i] >= tmax - band : ts[i] <= tmin + band) { sx += k % cw; sy += (k / cw) | 0; c++; } });
      return [sx / c, sy / c];
    };
    // bod obrazu -> terč: pixel k má souřadnice (i, j) a jeho střed odpovídá bx/by[k]; mezi středy plynule (bilineárně),
    // dřív se zaokrouhlovalo na celý pixel s posunem o půl pixelu (systematická chyba ~0,5 mm)
    const look = (x, y) => {
      const ch = this.ch;
      const xi = Math.min(cw - 2, Math.max(0, Math.floor(x))), yi = Math.min(ch - 2, Math.max(0, Math.floor(y)));
      const fx = Math.min(1, Math.max(0, x - xi)), fy = Math.min(1, Math.max(0, y - yi)), k = yi * cw + xi;
      const L = (A) => (A[k] * (1 - fx) + A[k + 1] * fx) * (1 - fy) + (A[k + cw] * (1 - fx) + A[k + cw + 1] * fx) * fy;
      return [L(bx), L(by)];
    };
    let A = endAvg(-1), B = endAvg(1);
    let tipImg, flImg, dir;
    if (len < 6) {
      tipImg = [mx, my]; flImg = [mx, my]; dir = [0, 0];
    } else {
      const foot = this.foot || [0, 900];
      const bA = look(A[0], A[1]), bB = look(B[0], B[1]);
      const dA = Math.hypot(bA[0] - foot[0], bA[1] - foot[1]), dB = Math.hypot(bB[0] - foot[0], bB[1] - foot[1]);
      // druhé vodítko: letka je široká, hrot tenký – šířka kusu ve čtvrtině u každého konce
      const q = 0.25 * len;
      let wA = 0, wB = 0;
      pix.forEach((k, i) => { if (ts[i] <= tmin + q) wA++; else if (ts[i] >= tmax - q) wB++; });
      const wide = len >= 14 && Math.max(wA, wB) >= 1.8 * Math.max(1, Math.min(wA, wB));
      // poloha kamery rozhoduje, jen když je jistá a konce jsou od ní znatelně různě daleko; jinak šířka
      const footSure = this.foot && Math.abs(dA - dB) > 25;
      let tipIsA = footSure ? dA <= dB : wide ? wA < wB : dA <= dB;
      // hrot musí být v terči: vyšel-li „hrot“ za okrajem a druhý konec uvnitř, je to obráceně (letka trčí přes okraj)
      const rA = Math.hypot(bA[0], bA[1]), rB = Math.hypot(bB[0], bB[1]), rT = tipIsA ? rA : rB, rF = tipIsA ? rB : rA;
      if (rT > 172 && rF < rT - 15) tipIsA = !tipIsA;
      this.lastTipCue = { footSure, wide, wA, wB, dA: Math.round(dA), dB: Math.round(dB) };
      if (tipIsA) { tipImg = A; flImg = B; dir = [-ux, -uy]; } else { tipImg = B; flImg = A; dir = [ux, uy]; }
      // dohledat tenký hrot nižším prahem
      const Tl = this.T * 0.55, ref = this.ref;
      let last = tipImg, miss = 0;
      for (let s = 1; s < 40; s++) {
        const x = tipImg[0] + dir[0] * s, y = tipImg[1] + dir[1] * s;
        let hit = false;
        for (const o of [0, -1, 1]) {
          const xi = Math.round(x - dir[1] * o - 0.5), yi = Math.round(y + dir[0] * o - 0.5);
          if (xi < 0 || yi < 0 || xi >= cw || yi >= this.ch) continue;
          const p = (yi * cw + xi) * 4, sh = this.sh || [0, 0];
          const xr = Math.min(cw - 1, Math.max(0, xi + sh[0])), yr = Math.min(this.ch - 1, Math.max(0, yi + sh[1])), r4 = (yr * cw + xr) * 4;
          const d = Math.max(Math.abs(px[p] - ref[r4]), Math.abs(px[p + 1] - ref[r4 + 1]), Math.abs(px[p + 2] - ref[r4 + 2]));
          if (d > Tl) { hit = true; break; }
        }
        if (hit) { last = [x, y]; miss = 0; } else if (++miss > 2) break;
      }
      tipImg = last;
    }
    let tip = look(tipImg[0], tipImg[1]);
    const fl = look(flImg[0], flImg[1]);
    let ax = fl[0] - tip[0], ay = fl[1] - tip[1];
    const al = Math.hypot(ax, ay) || 1;
    ax /= al; ay /= al;
    if (len >= 6) tip = [tip[0] - ax * this.tipExtend, tip[1] - ay * this.tipExtend];
    if (!isFinite(tip[0]) || !isFinite(tip[1])) return null;
    return { type: 'dart', tip, axis: [ax, ay], len: al, area: pix.length, tipImg, flImg };
  }
}

// Spojení zásahů z více kamer. Kamera vrací hrot a směr šipky (od hrotu k letce) v mm na terči.
export function fuseTips(evs) {
  if (evs.length === 1) return evs[0].tip;
  let best = null;
  // vezmeme dvojici s největším úhlem
  for (let i = 0; i < evs.length; i++) for (let j = i + 1; j < evs.length; j++) {
    const a = evs[i], b = evs[j];
    const cr = a.axis[0] * b.axis[1] - a.axis[1] * b.axis[0];
    if (!best || Math.abs(cr) > Math.abs(best.cr)) best = { a, b, cr };
  }
  const { a, b, cr } = best;
  const avg = [(a.tip[0] + b.tip[0]) / 2, (a.tip[1] + b.tip[1]) / 2];
  if (Math.abs(cr) < Math.sin(15 * Math.PI / 180) || a.len < 3 || b.len < 3) return avg;
  const dx = b.tip[0] - a.tip[0], dy = b.tip[1] - a.tip[1];
  const s = (dx * b.axis[1] - dy * b.axis[0]) / cr;
  const p = [a.tip[0] + s * a.axis[0], a.tip[1] + s * a.axis[1]];
  if (Math.hypot(p[0] - a.tip[0], p[1] - a.tip[1]) > 45 || Math.hypot(p[0] - b.tip[0], p[1] - b.tip[1]) > 45) return avg;
  return p;
}

export class Fusion {
  constructor(onDart, onOther, windowMs = 800) {
    this.onDart = onDart; this.onOther = onOther; this.windowMs = windowMs;
    this.pending = null; this.sources = new Set();
  }
  push(src, ev, now = performance.now()) {
    if (!ev) return;
    if (ev.type === 'dart') {
      if (this.pending && this.pending.evs[src]) this.flush();
      if (!this.pending) this.pending = { t: now, evs: {} };
      this.pending.evs[src] = ev;
      if (Object.keys(this.pending.evs).length >= Math.max(1, this.sources.size)) this.flush();
    } else if (ev.type === 'takeout' || ev.type === 'change' || ev.type === 'bounce') {
      if (this.pending) this.flush();
      this.onOther(ev, src);
    }
  }
  tick(now = performance.now()) { if (this.pending && now - this.pending.t > this.windowMs) this.flush(); }
  flush() {
    if (!this.pending) return;
    const evs = Object.values(this.pending.evs);
    this.pending = null;
    this.onDart(fuseTips(evs), evs);
  }
}
