// Compiles a dart2wasm-generated main module from `source` which can then
// be instantiated via the `instantiate` method.
//
// `source` needs to be a `Response` object (or promise thereof) e.g. created
// via the `fetch()` JS API.
export async function compileStreaming(source) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(
      await _compileStreaming(source, builtins), builtins);
}

// Compiles a dart2wasm-generated wasm module from `bytes` which is then
// instantiable via the `instantiate` method.
export async function compile(bytes) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(await WebAssembly.compile(bytes, builtins), builtins);
}

let _isCompileStreamingSupported;
async function _compileStreaming(source, builtins) {
  _isCompileStreamingSupported ??= WebAssembly.compileStreaming(
    new Response(
      new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,2,23,1,14,119,97,115,109,58,106,115,45,115,116,114,105,110,103,4,99,97,115,116,0,0]),
      {headers: {'Content-Type': 'application/wasm'}},
    ),
    builtins,
  ).then(() => false, (e) => e instanceof WebAssembly.CompileError);
  if (await _isCompileStreamingSupported) {
    return WebAssembly.compileStreaming(source, builtins);
  }
  return WebAssembly.compile(await (await source).arrayBuffer(), builtins);
}

class CompiledApp {
  constructor(module, builtins) {
    this.module = module;
    this.builtins = builtins;
  }

  // The second argument is an options object containing:
  // `loadDeferredModules` is a JS function that takes an array of module names
  //   matching wasm files produced by the dart2wasm compiler. It also takes a
  //   callback that should be invoked for each loaded module with 2 arguments:
  //   (1) the module name, (2) the loaded module in a format supported by
  //   `WebAssembly.compile` or `WebAssembly.compileStreaming`. The callback
  //   returns a Promise that resolves when the module is instantiated.
  //   loadDeferredModules should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  // `loadDeferredId` is a JS function that takes load ID produced by the
  //   compiler when the `use-load-ids` option is passed. Each load ID maps to
  //   one or more wasm files as specified in the emitted JSON file. It also
  //   takes a callback that should be invoked for each loaded module with 2
  //   arguments: (1) the module name, (2) the loaded module in a format
  //   supported by `WebAssembly.compile` or `WebAssembly.compileStreaming`.
  //   The callback returns a Promise that resolves when the module is
  //   instantiated.
  //   loadDeferredId should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  async instantiate(additionalImports, {loadDeferredModules, loadDeferredId} = {}) {
    let dartInstance;

    // Prints to the console
    function printToConsole(value) {
      if (typeof dartPrint == "function") {
        dartPrint(value);
        return;
      }
      if (typeof console == "object" && typeof console.log != "undefined") {
        console.log(value);
        return;
      }
      if (typeof print == "function") {
        print(value);
        return;
      }

      throw "Unable to print message: " + value;
    }

    // A special symbol attached to functions that wrap Dart functions.
    const jsWrappedDartFunctionSymbol = Symbol("JSWrappedDartFunction");

    function finalizeWrapper(dartFunction, wrapped) {
      wrapped.dartFunction = dartFunction;
      wrapped[jsWrappedDartFunctionSymbol] = true;
      return wrapped;
    }

    // Imports
    const dart2wasm = {
            AB: b => !!b,
      AC: Function.prototype.call.bind(DataView.prototype.setInt16),
      AD: x0 => x0.screen,
      AE: x0 => globalThis.parseFloat(x0),
      AF: x0 => x0.bottom,
      AG: x0 => x0.state,
      AH: x0 => x0.readText(),
      AI: (x0,x1) => { x0.max = x1 },
      AJ: (x0,x1) => x0.getRandomValues(x1),
      AK: () => new FileReader(),
      AL: x0 => new window.ImageDecoder(x0),
      B: s => printToConsole(s),
      BB: () => globalThis.document,
      BC: Function.prototype.call.bind(DataView.prototype.setUint16),
      BD: o => {
        if (o === null || o === undefined) return 0;
        if (typeof(o) === 'string') return 1;
        return 2;
      },
      BE: (x0,x1) => x0.getComputedStyle(x1),
      BF: x0 => x0.right,
      BG: (x0,x1) => x0.go(x1),
      BH: x0 => x0.clipboard,
      BI: (x0,x1) => { x0.disabled = x1 },
      BJ: () => globalThis.crypto,
      BK: (x0,x1) => x0.readAsArrayBuffer(x1),
      BL: x0 => x0.name,
      C: Function.prototype.call.bind(Number.prototype.toString),
      CB: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      CC: Function.prototype.call.bind(DataView.prototype.setUint8),
      CD: x0 => x0.tabIndex,
      CE: x0 => x0.documentElement,
      CF: x0 => x0.clientY,
      CG: (x0,x1) => x0.querySelectorAll(x1),
      CH: (x0,x1) => x0.writeText(x1),
      CI: (x0,x1) => { x0.scrollLeft = x1 },
      CJ: l => new DataView(new ArrayBuffer(l)),
      CK: x0 => x0.result,
      CL: x0 => x0.repetitionCount,
      D: Function.prototype.call.bind(BigInt.prototype.toString),
      DB: (x0,x1) => x0.focus(x1),
      DC: Function.prototype.call.bind(DataView.prototype.setInt8),
      DD: (x0,x1) => x0.contains(x1),
      DE: x0 => x0.computedStyleMap(),
      DF: x0 => x0.clientX,
      DG: (x0,x1) => x0.requestAnimationFrame(x1),
      DH: x0 => x0.unlock(),
      DI: (x0,x1) => { x0.spellcheck = x1 },
      DJ: x0 => new BroadcastChannel(x0),
      DK: () => new XMLHttpRequest(),
      DL: x0 => x0.frameCount,
      E: (exn) => {
        let stackString = exn.toString();
        let frames = stackString.split('\n');
        let drop = 4;
        if (frames[0].startsWith('Error')) {
            drop += 1;
        }
        return frames.slice(drop).join('\n');
      },
      EB: () => ({}),
      EC: Function.prototype.call.bind(DataView.prototype.getInt8),
      ED: x0 => x0.activeElement,
      EE: (x0,x1) => x0.get(x1),
      EF: x0 => x0.changedTouches,
      EG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      EH: (x0,x1) => x0.lock(x1),
      EI: (x0,x1) => { x0.disabled = x1 },
      EJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      EK: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      EL: x0 => x0.selectedTrack,
      F: () => new Error().stack,
      FB: (o, p, v) => o[p] = v,
      FC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int8Array) return 1;
        return 2;
      },
      FD: x0 => x0.parentNode,
      FE: (o, p) => p in o,
      FF: x0 => x0.key,
      FG: x0 => x0.now(),
      FH: x0 => x0.orientation,
      FI: x0 => globalThis.Module_soloud._setDataIsEnded(x0),
      FJ: x0 => x0.close(),
      FK: x0 => x0.send(),
      FL: x0 => x0.completed,
      G: s => JSON.stringify(s),
      GB: () => [],
      GC: (o, start, length) => new Float64Array(o.buffer, o.byteOffset + start, length),
      GD: x0 => x0.tagName,
      GE: (x0,x1) => { x0.textContent = x1 },
      GF: x0 => x0.identifier,
      GG: x0 => x0.performance,
      GH: (x0,x1) => x0.querySelector(x1),
      GI: x0 => globalThis.Module_soloud._disposeSound(x0),
      GJ: (x0,x1) => x0.postMessage(x1),
      GK: x0 => x0.type,
      GL: x0 => x0.ready,
      H: Function.prototype.call.bind(Number.prototype.toString),
      HB: (a, i) => a.push(i),
      HC: (o, start, length) => new Float32Array(o.buffer, o.byteOffset + start, length),
      HD: x0 => x0.target,
      HE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      HF: x0 => x0.touches,
      HG: (d, digits) => d.toFixed(digits),
      HH: (x0,x1) => { x0.title = x1 },
      HI: x0 => globalThis.Module_soloud._malloc(x0),
      HJ: (x0,x1) => { x0.onmessage = x1 },
      HK: x0 => x0.response,
      HL: x0 => x0.tracks,
      I: Function.prototype.call.bind(String.prototype.indexOf),
      IB: x0 => new Int8Array(x0),
      IC: (o, start, length) => new Uint32Array(o.buffer, o.byteOffset + start, length),
      ID: x0 => x0.clientY,
      IE: x0 => x0.matches,
      IF: x0 => x0.pressure,
      IG: x0 => x0.maxHeight,
      IH: (x0,x1) => x0.vibrate(x1),
      II: (x0,x1,x2) => globalThis.Module_soloud._addAudioDataStream(x0,x1,x2),
      IJ: x0 => x0.abort(),
      IK: (x0,x1) => { x0.responseType = x1 },
      IL: () => globalThis.window.ImageDecoder,
      J: (s, p, i) => s.lastIndexOf(p, i),
      JB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI8ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      JC: (o, start, length) => new Int32Array(o.buffer, o.byteOffset + start, length),
      JD: x0 => x0.clientX,
      JE: (x0,x1) => x0.matchMedia(x1),
      JF: x0 => x0.tiltY,
      JG: x0 => x0.maxWidth,
      JH: x0 => x0.arrayBuffer(),
      JI: x0 => globalThis.Module_soloud._free(x0),
      JJ: () => new AbortController(),
      JK: x0 => x0.vendor,
      JL: x0 => x0.canvasKitMaximumSurfaces,
      K: o => o,
      KB: x0 => new Uint8Array(x0),
      KC: (o, start, length) => new Uint16Array(o.buffer, o.byteOffset + start, length),
      KD: (x0,x1,x2) => x0.addEventListener(x1,x2),
      KE: x0 => x0.matches,
      KF: x0 => x0.tiltX,
      KG: x0 => x0.minHeight,
      KH: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof ArrayBuffer) return 1;
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
          return 2;
        }
        return 3;
      },
      KI: () => globalThis.Module_soloud.HEAPU8,
      KJ: (x0,x1,x2,x3,x4,x5) => ({method: x0,headers: x1,body: x2,credentials: x3,redirect: x4,signal: x5}),
      KK: x0 => x0.navigator,
      KL: a => a.pop(),
      L: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'number') return 1;
        return 2;
      },
      LB: x0 => new Uint8ClampedArray(x0),
      LC: (o, start, length) => new Int16Array(o.buffer, o.byteOffset + start, length),
      LD: (x0,x1,x2) => x0.setAttribute(x1,x2),
      LE: o => typeof o === 'function' && o[jsWrappedDartFunctionSymbol] === true,
      LF: x0 => x0.pointerType,
      LG: x0 => x0.minWidth,
      LH: x0 => x0.status,
      LI: (x0,x1,x2,x3,x4,x5,x6,x7,x8) => globalThis.Module_soloud._setBufferStream(x0,x1,x2,x3,x4,x5,x6,x7,x8),
      LJ: (x0,x1) => globalThis.fetch(x0,x1),
      LK: (x0,x1,x2,x3) => x0.putImageData(x1,x2,x3),
      LL: x0 => x0.hostElement,
      M: x0 => x0.index,
      MB: x0 => new Int16Array(x0),
      MC: (o, start, length) => new Uint8ClampedArray(o.buffer, o.byteOffset + start, length),
      MD: (x0,x1) => x0.closest(x1),
      ME: f => f.dartFunction,
      MF: x0 => x0.pointerId,
      MG: (x0,x1) => x0.removeProperty(x1),
      MH: (x0,x1) => x0.fetch(x1),
      MI: (x0,x1) => globalThis.Module_soloud.getValue(x0,x1),
      MJ: (x0,x1) => x0.get(x1),
      MK: x0 => x0.arrayBuffer(),
      ML: x0 => x0.location,
      N: o => String(o),
      NB: x0 => new Uint16Array(x0),
      NC: (o, start, length) => new Uint8Array(o.buffer, o.byteOffset + start, length),
      ND: (ms, c) =>
      setTimeout(() => dartInstance.exports.$invokeCallback(c),ms),
      NE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      NF: x0 => x0.getCoalescedEvents(),
      NG: (x0,x1) => x0.add(x1),
      NH: x0 => x0.content,
      NI: () => globalThis.Module_soloud._createWorkerInWasm(),
      NJ: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1,x2) { return wasmFunction(f,arguments.length,x0,x1,x2) }),
      NK: (x0,x1) => x0.transferFromImageBitmap(x1),
      NL: (x0,x1) => x0.getModifierState(x1),
      O: o => o === undefined,
      OB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI16ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      OC: (o, start, length) => new Int8Array(o.buffer, o.byteOffset + start, length),
      OD: (handle) => clearTimeout(handle),
      OE: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      OF: s => s.trimLeft(),
      OG: x0 => x0.data,
      OH: x0 => x0.document,
      OI: x0 => globalThis.Module_soloud._setMixerOutputCallback(x0),
      OJ: (x0,x1) => x0.forEach(x1),
      OK: x0 => x0.rasterEndMilliseconds,
      OL: x0 => x0.metaKey,
      P: (x0,x1) => x0.exec(x1),
      PB: x0 => new Int32Array(x0),
      PC: (x0,x1) => x0.querySelector(x1),
      PD: x0 => x0.maxTouchPoints,
      PE: (p, s, f) => p.then(s, (e) => f(e, e === undefined)),
      PF: (a, s) => a.join(s),
      PG: (x0,x1) => x0.removeAttribute(x1),
      PH: () => typeof dartUseDateNowForTicks !== "undefined",
      PI: x0 => globalThis.Module_soloud._advanceMixerCaptureReadPosition(x0),
      PJ: x0 => x0.name,
      PK: x0 => x0.rasterStartMilliseconds,
      PL: x0 => x0.altKey,
      Q: (x0,x1) => { x0.lastIndex = x1 },
      QB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      QC: (x0,x1) => x0.item(x1),
      QD: x0 => x0.platform,
      QE: (o, i) => o[i],
      QF: (x0,x1) => x0.error(x1),
      QG: (x0,x1) => { x0.value = x1 },
      QH: () => Date.now(),
      QI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      QJ: x0 => x0.statusText,
      QK: x0 => x0.imageBitmaps,
      QL: x0 => x0.ctrlKey,
      R: o => o,
      RB: x0 => new Uint32Array(x0),
      RC: x0 => x0.length,
      RD: s => new Date(s * 1000).getTimezoneOffset() * 60,
      RE: o => o.length,
      RF: () => globalThis.console,
      RG: (x0,x1) => { x0.value = x1 },
      RH: () => 1000 * performance.now(),
      RI: (x0,x1) => { x0.onmessage = x1 },
      RJ: x0 => x0.url,
      RK: (x0,x1) => { x0.height = x1 },
      RL: x0 => x0.isComposing,
      S: (s, m) => {
        try {
          return new RegExp(s, m);
        } catch (e) {
          return String(e);
        }
      },
      SB: x0 => new Float32Array(x0),
      SC: (x0,x1) => x0.querySelectorAll(x1),
      SD: Date.now,
      SE: o => {
        if (o === undefined) return 1;
        var type = typeof o;
        if (type === 'boolean') return 2;
        if (type === 'number') return 3;
        if (type === 'string') return 4;
        if (o instanceof Array) return 5;
        if (ArrayBuffer.isView(o)) {
          if (o instanceof Int8Array) return 6;
          if (o instanceof Uint8Array) return 7;
          if (o instanceof Uint8ClampedArray) return 8;
          if (o instanceof Int16Array) return 9;
          if (o instanceof Uint16Array) return 10;
          if (o instanceof Int32Array) return 11;
          if (o instanceof Uint32Array) return 12;
          if (o instanceof Float32Array) return 13;
          if (o instanceof Float64Array) return 14;
          if (o instanceof DataView) return 15;
        }
        if (o instanceof ArrayBuffer) return 16;
        // Feature check for `SharedArrayBuffer` before doing a type-check.
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
            return 17;
        }
        if (o instanceof Promise) return 18;
        return 19;
      },
      SF: s => s.trimRight(),
      SG: x0 => x0.value,
      SH: x0 => new Uint8Array(x0),
      SI: x0 => x0.data,
      SJ: x0 => x0.status,
      SK: (x0,x1) => { x0.width = x1 },
      SL: x0 => x0.code,
      T: o => o instanceof RegExp,
      TB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      TC: (x0,x1) => x0.getAttribute(x1),
      TD: (x0,x1) => x0.contains(x1),
      TE: x0 => x0.language,
      TF: x0 => x0.blur(),
      TG: x0 => x0.selectionDirection,
      TH: (x0,x1,x2) => x0.slice(x1,x2),
      TI: () => globalThis.Module_soloud.wasmWorker,
      TJ: x0 => x0.getReader(),
      TK: x0 => x0.convertToBlob(),
      TL: x0 => x0.repeat,
      U: (string, times) => string.repeat(times),
      UB: x0 => new Float64Array(x0),
      UC: x0 => x0.remove(),
      UD: (decoder, codeUnits) => decoder.decode(codeUnits),
      UE: (x0,x1,x2,x3) => x0.register(x1,x2,x3),
      UF: x0 => x0.button,
      UG: x0 => x0.selectionStart,
      UH: (x0,x1) => x0.decode(x1),
      UI: () => globalThis.Module_soloud._getVisualizationEnabled(),
      UJ: x0 => x0.read(),
      UK: (x0,x1,x2) => new ImageData(x0,x1,x2),
      UL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      V: o => o,
      VB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF64ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      VC: (x0,x1) => x0.appendChild(x1),
      VD: () => new TextDecoder("utf-8", {fatal: true}),
      VE: () => globalThis.window.FinalizationRegistry,
      VF: (x0,x1) => x0.prepend(x1),
      VG: x0 => x0.selectionEnd,
      VH: (x0,x1) => x0.adoptText(x1),
      VI: (x0,x1,x2,x3,x4) => globalThis.Module_soloud._initEngine(x0,x1,x2,x3,x4),
      VJ: x0 => x0.value,
      VK: (x0,x1) => x0.getContext(x1),
      VL: (x0,x1) => x0.canShare(x1),
      W: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'boolean') return 1;
        return 2;
      },
      WB: x0 => new ArrayBuffer(x0),
      WC: (x0,x1) => x0.append(x1),
      WD: () => new TextDecoder("utf-8", {fatal: false}),
      WE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      WF: x0 => x0.parentElement,
      WG: x0 => x0.value,
      WH: x0 => x0.first(),
      WI: () => globalThis.Module_soloud._dispose(),
      WJ: x0 => x0.done,
      WK: (x0,x1) => new OffscreenCanvas(x0,x1),
      WL: (x0,x1) => x0.share(x1),
      X: x0 => x0.dotAll,
      XB: (x0,x1,x2) => new Uint8Array(x0,x1,x2),
      XC: (x0,x1,x2,x3) => x0.setProperty(x1,x2,x3),
      XD: (a, i, v) => a[i] = v,
      XE: x0 => new window.FinalizationRegistry(x0),
      XF: x0 => x0.innerHeight,
      XG: x0 => x0.selectionDirection,
      XH: x0 => x0.next(),
      XI: () => globalThis.Module_soloud._stopMixerCapture(),
      XJ: x0 => x0.cancel(),
      XK: x0 => x0.allocationSize(),
      XL: x0 => x0.message,
      Y: x0 => x0.unicode,
      YB: (x0,x1,x2) => new DataView(x0,x1,x2),
      YC: x0 => x0.style,
      YD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI8ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      YE: (x0,x1) => x0.unregister(x1),
      YF: x0 => x0.innerWidth,
      YG: x0 => x0.selectionStart,
      YH: x0 => x0.current(),
      YI: () => globalThis.Module_soloud._isMixerCaptureRunning(),
      YJ: x0 => x0.body,
      YK: (x0,x1) => x0.copyTo(x1),
      YL: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      Z: x0 => x0.ignoreCase,
      ZB: (o, p) => o[p],
      ZC: x0 => x0.debugShowSemanticsNodes,
      ZD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI16ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      ZE: x0 => x0.preventDefault(),
      ZF: x0 => x0.height,
      ZG: x0 => x0.selectionEnd,
      ZH: (x0,x1) => new Intl.v8BreakIterator(x0,x1),
      ZI: () => globalThis.Module_soloud._isInited(),
      ZJ: x0 => x0.headers,
      ZK: (x0,x1) => { x0.height = x1 },
      ZL: (o, a) => o + a,
      a: x0 => x0.multiline,
      aB: (o) => new DataView(o.buffer, o.byteOffset, o.byteLength),
      aC: (x0,x1) => x0.warn(x1),
      aD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      aE: x0 => x0.parent,
      aF: x0 => x0.width,
      aG: (x0,x1) => { x0.name = x1 },
      aH: x0 => x0.v8BreakIterator,
      aI: () => {
        return typeof process != "undefined" &&
               Object.prototype.toString.call(process) == "[object process]" &&
               process.platform == "win32"
      },
      aJ: x0 => x0.signal,
      aK: (x0,x1) => { x0.width = x1 },
      aL: x0 => x0.children,
      b: (exn) => {
        if (exn instanceof Error) {
          return exn.stack;
        } else {
          return null;
        }
      },
      bB: Function.prototype.call.bind(Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength').get),
      bC: x0 => x0.console,
      bD: (s) => +s,
      bE: x0 => x0.timeStamp,
      bF: x0 => x0.clientHeight,
      bG: (x0,x1) => { x0.placeholder = x1 },
      bH: () => globalThis.Intl,
      bI: () => {
        // On browsers return `globalThis.location.href`
        if (globalThis.location != null) {
          return globalThis.location.href;
        }
        return null;
      },
      bJ: (o, offsetInBytes, lengthInBytes) => {
        var dst = new ArrayBuffer(lengthInBytes);
        new Uint8Array(dst).set(new Uint8Array(o, offsetInBytes, lengthInBytes));
        return new DataView(dst);
      },
      bK: (x0,x1) => x0.toDataURL(x1),
      bL: (x0,x1,x2) => ({files: x0,title: x1,text: x2}),
      c: (c) =>
      queueMicrotask(() => dartInstance.exports.$invokeCallback(c)),
      cB: o => o.byteOffset,
      cC: () => globalThis.window,
      cD: s => {
        if (!/^\s*[+-]?(?:Infinity|NaN|(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][+-]?\d+)?)\s*$/.test(s)) {
          return NaN;
        }
        return parseFloat(s);
      },
      cE: (x0,x1) => x0.hasAttribute(x1),
      cF: x0 => x0.clientWidth,
      cG: (x0,x1) => { x0.autocomplete = x1 },
      cH: (x0,x1) => x0.segment(x1),
      cI: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      cJ: (a, s, e) => a.slice(s, e),
      cK: (x0,x1,x2,x3) => x0.drawImage(x1,x2,x3),
      cL: (x0,x1) => ({files: x0,text: x1}),
      d: (x0,x1) => x0.didCreateEngineInitializer(x1),
      dB: o => o.buffer,
      dC: (o, c) => o instanceof c,
      dD: s => s.trim(),
      dE: x0 => x0.type,
      dF: x0 => x0.isConnected,
      dG: (x0,x1) => { x0.type = x1 },
      dH: x0 => x0.index,
      dI: x0 => x0.history,
      dJ: (x0,x1) => x0.removeItem(x1),
      dK: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9) => x0.drawImage(x1,x2,x3,x4,x5,x6,x7,x8,x9),
      dL: (x0,x1) => ({files: x0,title: x1}),
      e: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      eB: Function.prototype.call.bind(DataView.prototype.getUint8),
      eC: (string, token) => string.split(token),
      eD: (x0,x1) => x0[x1],
      eE: (x0,x1) => x0.getModifierState(x1),
      eF: x0 => x0.head,
      eG: (x0,x1) => { x0.name = x1 },
      eH: x0 => x0.next(),
      eI: x0 => x0.href,
      eJ: x0 => x0.localStorage,
      eK: (x0,x1) => x0.getContext(x1),
      eL: x0 => ({files: x0}),
      f: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      fB: (b, o) => new DataView(b, o),
      fC: o => o instanceof Array,
      fD: s => s.toUpperCase(),
      fE: x0 => x0.buttons,
      fF: (x0,x1) => { x0.content = x1 },
      fG: (x0,x1) => { x0.placeholder = x1 },
      fH: x0 => x0.value,
      fI: x0 => x0.location,
      fJ: (x0,x1,x2) => x0.setItem(x1,x2),
      fK: x0 => x0.displayHeight,
      fL: (x0,x1) => ({title: x0,text: x1}),
      g: (x0,x1) => ({initializeEngine: x0,autoStart: x1}),
      gB: (b, o, l) => new DataView(b, o, l),
      gC: (a, i) => a[i],
      gD: x0 => x0.pop(),
      gE: x0 => x0.ctrlKey,
      gF: (x0,x1) => { x0.name = x1 },
      gG: (x0,x1) => { x0.scrollTop = x1 },
      gH: x0 => x0.done,
      gI: () => globalThis.window,
      gJ: (x0,x1) => x0.getItem(x1),
      gK: x0 => x0.format,
      gL: () => ({}),
      h: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      hB: Function.prototype.call.bind(DataView.prototype.getFloat64),
      hC: a => a.length,
      hD: x0 => x0.flags,
      hE: x0 => x0.getBoundingClientRect(),
      hF: (x0,x1) => x0.removeChild(x1),
      hG: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      hH: (o, m, a) => o[m].apply(o, a),
      hI: (a, i) => a.splice(i, 1),
      hJ: x0 => x0.debugSkipFontRetryDelay,
      hK: x0 => x0.height,
      hL: (x0,x1,x2) => new File(x0,x1,x2),
      i: x0 => new Promise(x0),
      iB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float64Array) return 1;
        return 2;
      },
      iC: (x0,x1) => x0.test(x1),
      iD: x0 => x0.length,
      iE: x0 => x0.y,
      iF: x0 => x0.firstChild,
      iG: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      iH: x0 => x0.iterator,
      iI: (handle) => clearInterval(handle),
      iJ: (x0,x1,x2) => x0.set(x1,x2),
      iK: (x0,x1,x2,x3,x4) => x0.getImageData(x1,x2,x3,x4),
      iL: (x0,x1) => { x0.type = x1 },
      j: (x0,x1,x2) => x0.call(x1,x2),
      jB: Function.prototype.call.bind(DataView.prototype.setFloat64),
      jC: x0 => x0.userAgent,
      jD: x0 => x0.classList,
      jE: x0 => x0.x,
      jF: x0 => x0.viewConstraints,
      jG: s => {
        if (/[[\]{}()*+?.\\^$|]/.test(s)) {
            s = s.replace(/[[\]{}()*+?.\\^$|]/g, '\\$&');
        }
        return s;
      },
      jH: () => globalThis.Symbol,
      jI: (ms, c) =>
      setInterval(() => dartInstance.exports.$invokeCallback(c), ms),
      jJ: x0 => x0.fontFallbackBaseUrl,
      jK: x0 => x0.data,
      jL: x0 => x0.userAgent,
      k: (constructor, args) => {
        const factoryFunction = constructor.bind.apply(
            constructor, [null, ...args]);
        return new factoryFunction();
      },
      kB: (t, s) => t.set(s),
      kC: x0 => x0.navigator,
      kD: x0 => x0.relatedTarget,
      kE: x0 => x0.top,
      kF: x0 => x0.hostElement,
      kG: x0 => x0.keyCode,
      kH: (x0,x1) => new Intl.Segmenter(x0,x1),
      kI: () => Date.now(),
      kJ: (x0,x1,x2,x3,x4,x5,x6,x7,x8) => globalThis.Module_soloud._playWithLoopPoints(x0,x1,x2,x3,x4,x5,x6,x7,x8),
      kK: x0 => x0.naturalHeight,
      kL: (x0,x1) => x0.key(x1),
      l: x0 => new Array(x0),
      lB: Function.prototype.call.bind(DataView.prototype.setFloat32),
      lC: Function.prototype.call.bind(String.prototype.toLowerCase),
      lD: x0 => x0.hasFocus(),
      lE: x0 => x0.left,
      lF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      lG: (x0,x1) => x0.scrollIntoView(x1),
      lH: x0 => x0.Segmenter,
      lI: () => new Array(),
      lJ: x0 => ({type: x0}),
      lK: x0 => x0.naturalWidth,
      lL: x0 => x0.length,
      m: o => [o],
      mB: Function.prototype.call.bind(DataView.prototype.getFloat32),
      mC: Object.is,
      mD: x0 => x0.shiftKey,
      mE: x0 => x0.scrollTop,
      mF: x0 => ({runApp: x0}),
      mG: x0 => x0.multiViewEnabled,
      mH: x0 => x0.buffer,
      mI: (x0,x1) => new WebSocket(x0,x1),
      mJ: (x0,x1) => new Blob(x0,x1),
      mK: x0 => x0.displayWidth,
      mL: x0 => x0.extraAssets,
      n: (o0, o1) => [o0, o1],
      nB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float32Array) return 1;
        return 2;
      },
      nC: x0 => x0.vendor,
      nD: x0 => x0.body,
      nE: x0 => x0.offsetTop,
      nF: Function.prototype.call.bind(DataView.prototype.setBigInt64),
      nG: (x0,x1) => x0.replaceWith(x1),
      nH: x0 => x0.wasmMemory,
      nI: x0 => x0.reason,
      nJ: x0 => globalThis.URL.createObjectURL(x0),
      nK: x0 => x0.width,
      nL: x0 => x0.fontManifest,
      o: (o0, o1, o2) => [o0, o1, o2],
      oB: Function.prototype.call.bind(DataView.prototype.getUint32),
      oC: (x0,x1) => x0.createTextNode(x1),
      oD: x0 => x0.visibilityState,
      oE: x0 => x0.scrollLeft,
      oF: (o, start, length) => new BigInt64Array(o.buffer, o.byteOffset + start, length),
      oG: (x0,x1) => { x0.className = x1 },
      oH: () => globalThis.window._flutter_skwasmInstance,
      oI: x0 => x0.code,
      oJ: (x0,x1) => x0.append(x1),
      oK: x0 => x0.close(),
      oL: x0 => x0.assetManifest,
      p: (o0, o1, o2, o3) => [o0, o1, o2, o3],
      pB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint32Array) return 1;
        return 2;
      },
      pC: (x0,x1) => { x0.id = x1 },
      pD: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      pE: x0 => x0.offsetLeft,
      pF: Function.prototype.call.bind(DataView.prototype.getBigInt64),
      pG: (x0,x1) => { x0.tabIndex = x1 },
      pH: () => new TextDecoder(),
      pI: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      pJ: x0 => x0.click(),
      pK: (x0,x1,x2,x3,x4,x5) => x0.createImageBitmap(x1,x2,x3,x4,x5),
      pL: x0 => x0.buildConfig,
      q: (x0,x1,x2) => { x0[x1] = x2 },
      qB: Function.prototype.call.bind(DataView.prototype.getInt32),
      qC: (x0,x1) => { x0.nonce = x1 },
      qD: x0 => x0.disconnect(),
      qE: x0 => x0.offsetParent,
      qF: (x0,x1,x2,x3) => x0.pushState(x1,x2,x3),
      qG: (x0,x1) => { x0.action = x1 },
      qH: (map, o, v) => map.set(o, v),
      qI: (x0,x1,x2,x3) => x0.removeEventListener(x1,x2,x3),
      qJ: x0 => x0.remove(),
      qK: (x0,x1) => x0.createImageBitmap(x1),
      qL: x0 => x0.length,
      r: (o, p) => o[p],
      rB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int32Array) return 1;
        return 2;
      },
      rC: x0 => x0.nonce,
      rD: x0 => new Intl.Locale(x0),
      rE: x0 => x0.offsetY,
      rF: x0 => x0.history,
      rG: (x0,x1) => { x0.method = x1 },
      rH: (map, o) => map.get(o),
      rI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      rJ: x0 => globalThis.URL.revokeObjectURL(x0),
      rK: x0 => new Blob(x0),
      rL: x0 => x0.getReader(),
      s: () => globalThis,
      sB: o => o instanceof Uint16Array,
      sC: () => globalThis.window.flutterConfiguration,
      sD: x0 => x0.region,
      sE: x0 => x0.offsetX,
      sF: x0 => x0.search,
      sG: (x0,x1) => { x0.noValidate = x1 },
      sH: () => new WeakMap(),
      sI: (o, t) => typeof o === t,
      sJ: x0 => x0.body,
      sK: x0 => x0.close(),
      sL: x0 => x0.value,
      t: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      tB: Function.prototype.call.bind(DataView.prototype.getUint16),
      tC: (x0,x1) => x0.attachShadow(x1),
      tD: x0 => x0.script,
      tE: (o, p, r) => o.replace(p, () => r),
      tF: x0 => x0.location,
      tG: x0 => x0.click(),
      tH: (x0,x1,x2) => x0.insertBefore(x1,x2),
      tI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      tJ: () => globalThis.document,
      tK: (x0,x1) => { x0.src = x1 },
      tL: x0 => x0.done,
      u: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      uB: o => o instanceof Int16Array,
      uC: (x0,x1) => x0.createElement(x1),
      uD: x0 => x0.language,
      uE: (o, p, r) => o.replaceAll(p, () => r),
      uF: x0 => x0.pathname,
      uG: (x0,x1) => x0.getElementsByClassName(x1),
      uH: x0 => x0.id,
      uI: (x0,x1,x2) => x0.close(x1,x2),
      uJ: (x0,x1) => { x0.display = x1 },
      uK: x0 => x0.duration,
      uL: x0 => x0.read(),
      v: (x0,x1) => ({addView: x0,removeView: x1}),
      vB: Function.prototype.call.bind(DataView.prototype.getInt16),
      vC: x0 => x0.scale,
      vD: x0 => x0.languages,
      vE: x0 => x0.deltaMode,
      vF: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      vG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      vH: x0 => x0.offsetHeight,
      vI: (x0,x1) => x0.close(x1),
      vJ: x0 => x0.style,
      vK: (x0,x1) => ({frameIndex: x0,completeFramesOnly: x1}),
      vL: x0 => x0.body,
      w: (l, r) => l === r,
      wB: o => o instanceof Uint8ClampedArray,
      wC: x0 => x0.visualViewport,
      wD: (x0,x1) => x0.observe(x1),
      wE: x0 => x0.deltaY,
      wF: o => {
        const proto = Object.getPrototypeOf(o);
        return proto === Object.prototype || proto === null;
      },
      wG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF64ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      wH: x0 => x0.offsetWidth,
      wI: x0 => x0.close(),
      wJ: (x0,x1) => { x0.download = x1 },
      wK: (x0,x1) => x0.decode(x1),
      wL: x0 => x0.assetBase,
      x: x0 => x0.random(),
      xB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint8Array) return 1;
        return 2;
      },
      xC: x0 => x0.devicePixelRatio,
      xD: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      xE: x0 => x0.deltaX,
      xF: o => Object.keys(o),
      xG: (x0,x1) => x0.dispatchEvent(x1),
      xH: x0 => x0.stopPropagation(),
      xI: (x0,x1) => x0.send(x1),
      xJ: (x0,x1) => { x0.href = x1 },
      xK: x0 => x0.image,
      xL: x0 => x0.loader,
      y: () => globalThis.Math,
      yB: Function.prototype.call.bind(DataView.prototype.setInt32),
      yC: x0 => x0.height,
      yD: x0 => new ResizeObserver(x0),
      yE: x0 => x0.wheelDeltaY,
      yF: x0 => x0.state,
      yG: (x0,x1) => x0.createEvent(x1),
      yH: x0 => x0.disabled,
      yI: x0 => x0.readyState,
      yJ: (x0,x1) => x0.createElement(x1),
      yK: x0 => x0.close(),
      yL: () => globalThis._flutter,
      z: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      zB: Function.prototype.call.bind(DataView.prototype.setUint32),
      zC: x0 => x0.width,
      zD: (x0,x1) => x0.getPropertyValue(x1),
      zE: x0 => x0.wheelDeltaX,
      zF: x0 => x0.hash,
      zG: (x0,x1,x2,x3) => x0.initEvent(x1,x2,x3),
      zH: (x0,x1) => { x0.min = x1 },
      zI: (x0,x1) => { x0.binaryType = x1 },
      zJ: o => o.byteLength,
      zK: (x0,x1,x2,x3,x4) => ({type: x0,data: x1,premultiplyAlpha: x2,colorSpaceConversion: x3,preferAnimation: x4}),

    };

    const baseImports = {
      _: dart2wasm,
      Math: Math,
      Date: Date,
      Object: Object,
      Array: Array,
      Reflect: Reflect,
      WebAssembly: {
        JSTag: WebAssembly.JSTag,
      },
      "": new Proxy({}, { get(_, prop) { return prop; } }),

    };

    

    dartInstance = await WebAssembly.instantiate(this.module, {
      ...baseImports,
      ...additionalImports,
      
    });

    return new InstantiatedApp(this, dartInstance);
  }
}

class InstantiatedApp {
  constructor(compiledApp, instantiatedModule) {
    this.compiledApp = compiledApp;
    this.instantiatedModule = instantiatedModule;
  }

  // Call the main function with the given arguments.
  invokeMain(...args) {
    this.instantiatedModule.exports.$invokeMain(args);
  }
}
