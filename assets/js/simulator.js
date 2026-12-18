/* ==========================================================================
   RMUTI Computer Programming (2/2569) — Interactive Step-by-Step Engine
   Powers:
   1. Neo-Brutalist Browser Mockup Simulator (Flowchart + C Code + RAM + Console)
   2. Live Custom Input Recalculation + Multi-Scenario Tabs + Auto-Play
   3. Interactive Multiple-Choice Self-Check Quiz
   4. Global Chapter Switcher Dropdown
   ========================================================================== */

(function () {
  'use strict';

  var CHAPTER_MANIFEST = [
    { slug: 'index.html', root: true, label: '🏠 หน้าแรก Course Hub (16 สัปดาห์)' },
    { slug: 'ch01.html', label: 'W2 · บทที่ 1 ความรู้คอมพิวเตอร์ & เลขฐาน' },
    { slug: 'ch02.html', label: 'W3 · บทที่ 2 โครงสร้างภาษา C & printf()' },
    { slug: 'ch03.html', label: 'W4 · บทที่ 3 รับข้อมูล scanf() & นิพจน์' },
    { slug: 'ch04.html', label: 'W5 · บทที่ 4 ผังงาน & if-else สองทาง' },
    { slug: 'ch05.html', label: 'W7 · บทที่ 5 ทางเลือกหลายทาง & ตรรกศาสตร์' },
    { slug: 'w09-debugging.html', label: 'W9 · ⭐ โมดูลพิเศษ Debugging & Trace Table' },
    { slug: 'ch06.html', label: 'W10 · บทที่ 6 วนรอบ while & do-while' },
    { slug: 'ch07.html', label: 'W11 · บทที่ 7 วนรอบ for & Nested Loop' },
    { slug: 'ch08.html', label: 'W12 · บทที่ 8 ฟังก์ชัน (Functions)' },
    { slug: 'ch09.html', label: 'W13 · บทที่ 9 อาเรย์ 1D & 2D (Arrays)' },
    { slug: 'ch10.html', label: 'W14 · บทที่ 10 ข้อความ & ตัวชี้ (Strings & Pointers)' },
    { slug: 'ch11.html', label: 'W15 · บทที่ 11 โครงสร้างข้อมูล & ไฟล์ (Struct & File)' }
  ];

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- Global Chapter Dropdown ---------- */
  function initChapterJump() {
    var selects = document.querySelectorAll('[data-chapter-jump]');
    if (!selects.length) return;
    var path = window.location.pathname.replace(/\\/g, '/');
    var inLessons = path.indexOf('/lessons/') !== -1;

    selects.forEach(function (sel) {
      sel.innerHTML = '';
      CHAPTER_MANIFEST.forEach(function (item) {
        var opt = document.createElement('option');
        var targetHref;
        if (item.root) {
          targetHref = inLessons ? '../index.html' : 'index.html';
        } else {
          targetHref = inLessons ? item.slug : 'lessons/' + item.slug;
        }
        opt.value = targetHref;
        opt.textContent = item.label;
        if (path.slice(-item.slug.length) === item.slug) {
          opt.selected = true;
        }
        sel.appendChild(opt);
      });

      sel.addEventListener('change', function () {
        if (sel.value) {
          window.location.href = sel.value;
        }
      });
    });
  }

  /* ---------- Interactive Step-by-Step Simulator ---------- */
  function initSimulator(containerId, config) {
    var root = document.getElementById(containerId);
    if (!root || !config || !config.scenarios || !config.scenarios.length) return;

    var state = {
      scenarioIdx: 0,
      stepIdx: 0,
      inputs: {},
      simData: null,
      timer: null
    };

    function stopAuto() {
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
      var playBtn = root.querySelector('[data-sim-play]');
      if (playBtn) playBtn.textContent = '⏯ เล่นอัตโนมัติ';
    }

    function loadScenario(idx) {
      stopAuto();
      state.scenarioIdx = idx;
      var sc = config.scenarios[idx];
      state.inputs = {};
      (sc.inputs || []).forEach(function (inp) {
        state.inputs[inp.key] = inp.value;
      });
      rebuildTrace();
      renderShell();
      renderStep();
    }

    function rebuildTrace() {
      var sc = config.scenarios[state.scenarioIdx];
      state.simData = sc.build(Object.assign({}, state.inputs));
      if (!state.simData.steps || !state.simData.steps.length) {
        state.simData.steps = [{
          line: 1,
          flowId: '',
          ram: [],
          console: '',
          explain: 'พร้อมเริ่มต้นจำลองการทำงาน'
        }];
      }
      state.stepIdx = 0;
    }

    function renderShell() {
      var sc = config.scenarios[state.scenarioIdx];
      var showExplanation = config.showExplanation !== false;
      var presetBtns = '';
      if (config.scenarios.length > 1) {
        presetBtns = '<div class="sim-preset-group">' +
          config.scenarios.map(function (s, i) {
            var cls = i === state.scenarioIdx ? 'btn btn-sm btn-black' : 'btn btn-sm btn-white';
            return '<button type="button" class="' + cls + '" data-sc-idx="' + i + '">' + escapeHtml(s.label) + '</button>';
          }).join('') +
        '</div>';
      }

      var inputControls = '';
      if (sc.inputs && sc.inputs.length) {
        inputControls = '<div class="sim-inputs-group">' +
          sc.inputs.map(function (inp) {
            if (inp.type === 'select' && inp.options) {
              var opts = inp.options.map(function (o) {
                var sel = String(o.value) === String(state.inputs[inp.key]) ? ' selected' : '';
                return '<option value="' + escapeHtml(o.value) + '"' + sel + '>' + escapeHtml(o.label) + '</option>';
              }).join('');
              return '<label style="font-weight:700;font-size:0.84rem;display:inline-flex;align-items:center;gap:6px;">' +
                escapeHtml(inp.label) +
                '<select class="sim-input" data-inp-key="' + escapeHtml(inp.key) + '">' + opts + '</select></label>';
            }
            var wideCls = inp.wide ? ' wide' : '';
            var typeAttr = inp.type === 'number' ? 'number' : 'text';
            var minAttr = inp.min != null ? ' min="' + inp.min + '"' : '';
            var maxAttr = inp.max != null ? ' max="' + inp.max + '"' : '';
            return '<label style="font-weight:700;font-size:0.84rem;display:inline-flex;align-items:center;gap:6px;">' +
              escapeHtml(inp.label) +
              '<input type="' + typeAttr + '"' + minAttr + maxAttr +
              ' class="sim-input' + wideCls + '" data-inp-key="' + escapeHtml(inp.key) + '" value="' + escapeHtml(state.inputs[inp.key]) + '" />' +
              '</label>';
          }).join('') +
          '<button type="button" class="btn btn-sm btn-sage" data-sim-apply>⚡ จำลองค่าใหม่</button>' +
        '</div>';
      }

      var codeHtml = (state.simData.code || []).map(function (line, i) {
        return '<div class="sim-code-line" data-code-ln="' + (i + 1) + '">' +
          '<span class="sim-ln">' + (i + 1) + '</span>' +
          '<span>' + escapeHtml(line) + '</span>' +
        '</div>';
      }).join('');

      var flowHtml = (state.simData.flow || []).map(function (node, i) {
        var shapeCls = node.shape || 'proc';
        var inner = shapeCls === 'io' ? '<span>' + escapeHtml(node.text) + '</span>' : escapeHtml(node.text);
        var arrow = i < state.simData.flow.length - 1
          ? '<div class="flow-arrow">↓' + (node.arrowLabel ? ' ' + escapeHtml(node.arrowLabel) : '') + '</div>'
          : '';
        return '<div class="flow-node ' + shapeCls + '" data-flow-id="' + escapeHtml(node.id) + '">' + inner + '</div>' + arrow;
      }).join('');

      root.innerHTML =
        '<div class="browser-mockup">' +
          '<div class="browser-bar">' +
            '<div class="browser-dots">' +
              '<span class="browser-dot red"></span>' +
              '<span class="browser-dot yellow"></span>' +
              '<span class="browser-dot green"></span>' +
            '</div>' +
            '<div class="browser-title">' + escapeHtml(sc.windowTitle || 'onlinegdb-simulator://trace.c') + '</div>' +
            '<span class="tag-chip yellow">SPOILER-FREE SIM</span>' +
          '</div>' +
          '<div class="sim-controls-bar">' +
            presetBtns +
            inputControls +
            '<div class="sim-action-group">' +
              '<button type="button" class="btn btn-sm btn-white" data-sim-prev>◀ ย้อน</button>' +
              '<button type="button" class="btn btn-sm btn-black" data-sim-next>▶ Step ถัดไป</button>' +
              (config.allowSkip ? '<button type="button" class="btn btn-sm btn-sage" data-sim-skip>⏭ ข้ามไปผลลัพธ์</button>' : '') +
              '<button type="button" class="btn btn-sm btn-white" data-sim-play>⏯ เล่นอัตโนมัติ</button>' +
              '<button type="button" class="btn btn-sm btn-white" data-sim-reset>↺ รีเซ็ต</button>' +
            '</div>' +
          '</div>' +
          '<div class="sim-progress-strip">' +
            '<div><span class="sim-step-badge" data-sim-counter>STEP 1 / 1</span> <span data-sim-title style="margin-left:8px;"></span></div>' +
            '<div style="color:var(--sage);">กดปุ่ม ▶ Step ถัดไป เพื่อไล่ดูผังงาน + RAM ทีละจังหวะ</div>' +
          '</div>' +
          '<div class="sim-workbench">' +
            '<div class="sim-panel">' +
              '<div class="sim-panel-hdr"><span>1. ผังงาน (Flowchart Trace)</span><span class="mono" style="font-size:0.76rem;">FLOW</span></div>' +
              '<div class="sim-panel-body"><div class="flow-stack">' + flowHtml + '</div></div>' +
            '</div>' +
            '<div class="sim-panel">' +
              '<div class="sim-panel-hdr dark"><span>2. โค้ดตัวอย่างคล้ายโจทย์ (C Code)</span><span class="mono" style="font-size:0.76rem;">GCC C11</span></div>' +
              '<div class="sim-code-lines">' + codeHtml + '</div>' +
            '</div>' +
            '<div class="sim-panel">' +
              '<div class="sim-panel-hdr"><span>3. หน่วยความจำ (RAM / Variables)</span><span class="mono" style="font-size:0.76rem;">MEMORY</span></div>' +
              '<div class="sim-panel-body"><div class="ram-grid" data-sim-ram></div></div>' +
            '</div>' +
            '<div class="sim-panel">' +
              '<div class="sim-panel-hdr dark"><span>4. หน้าจอ Console' + (showExplanation ? ' &amp; คำอธิบาย' : '') + '</span><span class="mono" style="font-size:0.76rem;">STDOUT</span></div>' +
              '<div class="sim-panel-body">' +
                '<div class="console-box" data-sim-console></div>' +
                (showExplanation ? '<div class="explain-box" data-sim-explain></div>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      /* Bind Events */
      root.querySelectorAll('[data-sc-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          loadScenario(parseInt(btn.getAttribute('data-sc-idx'), 10));
        });
      });

      var applyBtn = root.querySelector('[data-sim-apply]');
      if (applyBtn) {
        applyBtn.addEventListener('click', function () {
          stopAuto();
          root.querySelectorAll('[data-inp-key]').forEach(function (el) {
            state.inputs[el.getAttribute('data-inp-key')] = el.value;
          });
          rebuildTrace();
          renderShell();
          renderStep();
        });
      }

      root.querySelector('[data-sim-prev]').addEventListener('click', function () {
        stopAuto();
        if (state.stepIdx > 0) {
          state.stepIdx--;
          renderStep();
        }
      });

      root.querySelector('[data-sim-next]').addEventListener('click', function () {
        stopAuto();
        if (state.stepIdx < state.simData.steps.length - 1) {
          state.stepIdx++;
          renderStep();
        }
      });

      root.querySelector('[data-sim-reset]').addEventListener('click', function () {
        stopAuto();
        state.stepIdx = 0;
        renderStep();
      });

      var skipBtn = root.querySelector('[data-sim-skip]');
      if (skipBtn) {
        skipBtn.addEventListener('click', function () {
          stopAuto();
          state.stepIdx = state.simData.steps.length - 1;
          renderStep();
        });
      }

      root.querySelector('[data-sim-play]').addEventListener('click', function () {
        if (state.timer) {
          stopAuto();
          return;
        }
        if (state.stepIdx >= state.simData.steps.length - 1) {
          state.stepIdx = 0;
          renderStep();
        }
        var playBtn = root.querySelector('[data-sim-play]');
        playBtn.textContent = '⏸ หยุดเล่น';
        state.timer = setInterval(function () {
          if (state.stepIdx < state.simData.steps.length - 1) {
            state.stepIdx++;
            renderStep();
          } else {
            stopAuto();
          }
        }, 1250);
      });
    }

    function renderStep() {
      var steps = state.simData.steps;
      var cur = steps[state.stepIdx];

      var counterEl = root.querySelector('[data-sim-counter]');
      if (counterEl) counterEl.textContent = 'STEP ' + (state.stepIdx + 1) + ' / ' + steps.length;

      var titleEl = root.querySelector('[data-sim-title]');
      if (titleEl) titleEl.textContent = cur.badge || '';

      root.querySelector('[data-sim-prev]').disabled = state.stepIdx === 0;
      root.querySelector('[data-sim-next]').disabled = state.stepIdx >= steps.length - 1;

      root.querySelectorAll('[data-code-ln]').forEach(function (el) {
        var ln = parseInt(el.getAttribute('data-code-ln'), 10);
        el.classList.toggle('active', ln === cur.line);
      });

      root.querySelectorAll('[data-flow-id]').forEach(function (el) {
        el.classList.toggle('active', el.getAttribute('data-flow-id') === cur.flowId);
      });

      var ramEl = root.querySelector('[data-sim-ram]');
      if (ramEl) {
        if (!cur.ram || !cur.ram.length) {
          ramEl.innerHTML = '<div style="font-size:0.85rem;color:#52525b;">ยังไม่มีตัวแปรถูกจองในขั้นนี้</div>';
        } else {
          ramEl.innerHTML = cur.ram.map(function (cell) {
            var chg = cell.changed ? ' changed' : '';
            return '<div class="ram-cell' + chg + '">' +
              '<div class="ram-top"><span>' + escapeHtml(cell.type || 'var') + '</span><span>' + escapeHtml(cell.addr || '') + '</span></div>' +
              '<div class="ram-name">' + escapeHtml(cell.name) + '</div>' +
              '<div class="ram-val">' + escapeHtml(cell.val) + '</div>' +
            '</div>';
          }).join('');
        }
      }

      var conEl = root.querySelector('[data-sim-console]');
      if (conEl) {
        conEl.textContent = cur.console || '(ยังไม่มีผลลัพธ์ออกทางหน้าจอ)';
      }

      var expEl = config.showExplanation === false ? null : root.querySelector('[data-sim-explain]');
      if (expEl) {
        expEl.innerHTML = '💡 <strong>อธิบายขั้นนี้:</strong> ' + escapeHtml(cur.explain || '');
      }
    }

    loadScenario(0);
  }

  /* ---------- Interactive Self-Check Quiz ---------- */
  function initQuiz(containerId, questions) {
    var root = document.getElementById(containerId);
    if (!root || !questions || !questions.length) return;

    root.innerHTML = '<div class="quiz-list">' +
      questions.map(function (item, qIdx) {
        var optsHtml = item.options.map(function (opt, oIdx) {
          return '<button type="button" class="quiz-opt" data-q="' + qIdx + '" data-o="' + oIdx + '">' +
            escapeHtml(opt) +
          '</button>';
        }).join('');
        return '<div class="quiz-card" data-qcard="' + qIdx + '">' +
          '<div class="quiz-q">ข้อที่ ' + (qIdx + 1) + '. ' + escapeHtml(item.q) + '</div>' +
          '<div class="quiz-opts">' + optsHtml + '</div>' +
          '<div class="quiz-feedback" data-qfb="' + qIdx + '"></div>' +
        '</div>';
      }).join('') +
    '</div>';

    root.querySelectorAll('.quiz-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var qIdx = parseInt(btn.getAttribute('data-q'), 10);
        var oIdx = parseInt(btn.getAttribute('data-o'), 10);
        var item = questions[qIdx];
        var card = root.querySelector('[data-qcard="' + qIdx + '"]');
        var fb = root.querySelector('[data-qfb="' + qIdx + '"]');

        card.querySelectorAll('.quiz-opt').forEach(function (b, idx) {
          b.classList.remove('correct', 'wrong');
          if (idx === item.answer) {
            b.classList.add('correct');
          } else if (idx === oIdx) {
            b.classList.add('wrong');
          }
        });

        fb.classList.add('show');
        if (oIdx === item.answer) {
          fb.style.backgroundColor = 'var(--yellow)';
          fb.textContent = '✅ ถูกต้อง! ' + item.explain;
        } else {
          fb.style.backgroundColor = 'var(--sage)';
          fb.textContent = '❌ ลองดูใหม่นะ: ' + item.explain;
        }
      });
    });
  }

  function initDrawingOverlay() {
    if (document.getElementById('drawing-canvas')) return;

    var canvas = document.createElement('canvas');
    canvas.id = 'drawing-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    var toolbar = document.createElement('div');
    toolbar.className = 'drawing-toolbar';
    toolbar.setAttribute('role', 'toolbar');
    toolbar.setAttribute('aria-label', 'เครื่องมือวาดบนหน้า');
    toolbar.innerHTML =
      '<button id="drawing-toggle" type="button" class="btn btn-sm btn-black" aria-pressed="false">✍️ เปิดโหมดวาด</button>' +
      '<div class="draw-tools" data-draw-tools hidden>' +
        '<label>สี <input data-draw-color type="color" value="#e11d48" aria-label="เลือกสีปากกา" /></label>' +
        '<label>ขนาด <input data-draw-size type="range" min="1" max="16" value="4" aria-label="เลือกขนาดเส้น" /><output data-draw-size-label>4 px</output></label>' +
        '<label>เครื่องมือ <select data-draw-mode aria-label="เลือกเครื่องมือวาด">' +
          '<option value="pen">ปากกา</option>' +
          '<option value="erase-part">ยางลบบางส่วน</option>' +
          '<option value="erase-stroke">ลบทั้งเส้น</option>' +
        '</select></label>' +
        '<button data-draw-clear type="button" class="btn btn-sm btn-white">ล้างทั้งหมด</button>' +
        '<button data-draw-save type="button" class="btn btn-sm btn-sage">ส่งออกเส้น PNG</button>' +
      '</div>' +
      '<span class="drawing-status" data-draw-status role="status" aria-live="polite">เลือก “เปิดโหมดวาด” เพื่อเริ่มเขียนด้วยปากกา</span>';
    document.body.appendChild(toolbar);

    var toggle = document.getElementById('drawing-toggle');
    var context = canvas.getContext('2d');
    var tools = toolbar.querySelector('[data-draw-tools]');
    var colorInput = toolbar.querySelector('[data-draw-color]');
    var sizeInput = toolbar.querySelector('[data-draw-size]');
    var sizeLabel = toolbar.querySelector('[data-draw-size-label]');
    var modeInput = toolbar.querySelector('[data-draw-mode]');
    var clearButton = toolbar.querySelector('[data-draw-clear]');
    var saveButton = toolbar.querySelector('[data-draw-save]');
    var status = toolbar.querySelector('[data-draw-status]');
    var strokes = [];
    var activeStroke = null;
    var activePointerId = null;
    var pixelRatio = 1;

    function lineWidth(stroke, point) {
      return Math.max(1, stroke.width * (0.25 + 0.75 * point.pressure));
    }

    function drawSegment(stroke, previous, point) {
      context.beginPath();
      context.moveTo(previous.x, previous.y);
      context.lineTo(point.x, point.y);
      context.lineWidth = (lineWidth(stroke, previous) + lineWidth(stroke, point)) / 2;
      context.stroke();
    }

    function drawStroke(stroke) {
      if (!stroke.points.length) return;

      context.save();
      context.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
      context.strokeStyle = stroke.color;
      context.fillStyle = stroke.color;
      context.lineCap = 'round';
      context.lineJoin = 'round';

      var first = stroke.points[0];
      context.beginPath();
      context.arc(first.x, first.y, lineWidth(stroke, first) / 2, 0, Math.PI * 2);
      context.fill();

      for (var i = 1; i < stroke.points.length; i++) {
        drawSegment(stroke, stroke.points[i - 1], stroke.points[i]);
      }

      context.restore();
    }

    function redraw() {
      context.clearRect(0, 0, canvas.width / pixelRatio, canvas.height / pixelRatio);
      strokes.forEach(drawStroke);
    }

    function resizeCanvas() {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * pixelRatio);
      canvas.height = Math.round(window.innerHeight * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      redraw();
    }

    function updateModeStatus() {
      var messages = {
        pen: 'โหมดปากกา: ลากเพื่อวาดเส้นใหม่',
        'erase-part': 'ยางลบบางส่วน: ลากทับบริเวณที่ต้องการลบ',
        'erase-stroke': 'ลบทั้งเส้น: แตะหรือลากผ่านเส้นที่ต้องการลบ'
      };
      status.textContent = messages[modeInput.value];
    }

    function setDrawingMode(enabled) {
      document.body.classList.toggle('drawing-mode', enabled);
      toolbar.classList.toggle('active', enabled);
      toggle.setAttribute('aria-pressed', String(enabled));
      toggle.textContent = enabled ? '✍️ ปิดโหมดวาด' : '✍️ เปิดโหมดวาด';
      tools.hidden = !enabled;
      if (enabled) {
        updateModeStatus();
      } else {
        status.textContent = 'เลือก “เปิดโหมดวาด” เพื่อเริ่มเขียนด้วยปากกา';
      }
    }

    function getPoint(event) {
      var pressure = event.pointerType === 'pen' && event.pressure > 0
        ? event.pressure
        : 0.5;

      return {
        x: event.clientX,
        y: event.clientY,
        pressure: pressure
      };
    }

    function distanceToSegment(point, start, end) {
      var dx = end.x - start.x;
      var dy = end.y - start.y;
      var lengthSquared = dx * dx + dy * dy;
      if (!lengthSquared) {
        return Math.hypot(point.x - start.x, point.y - start.y);
      }

      var progress = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared;
      progress = Math.max(0, Math.min(1, progress));
      var closestX = start.x + progress * dx;
      var closestY = start.y + progress * dy;
      return Math.hypot(point.x - closestX, point.y - closestY);
    }

    function eraseStrokeAt(point) {
      for (var i = strokes.length - 1; i >= 0; i--) {
        var stroke = strokes[i];
        if (stroke.erase) continue;

        var tolerance = Math.max(12, stroke.width / 2 + 8);
        var hit = stroke.points.length === 1 &&
          Math.hypot(point.x - stroke.points[0].x, point.y - stroke.points[0].y) <= tolerance;

        for (var j = 1; !hit && j < stroke.points.length; j++) {
          hit = distanceToSegment(point, stroke.points[j - 1], stroke.points[j]) <= tolerance;
        }

        if (hit) {
          strokes.splice(i, 1);
          redraw();
          status.textContent = 'ลบเส้นที่เลือกทั้งเส้นแล้ว';
          return true;
        }
      }

      return false;
    }

    toggle.addEventListener('click', function () {
      setDrawingMode(toggle.getAttribute('aria-pressed') !== 'true');
    });

    canvas.addEventListener('pointerdown', function (event) {
      if (event.pointerType !== 'pen' && event.pointerType !== 'mouse') return;

      event.preventDefault();
      activePointerId = event.pointerId;
      canvas.setPointerCapture(activePointerId);
      if (modeInput.value === 'erase-stroke') {
        activeStroke = null;
        eraseStrokeAt(getPoint(event));
        return;
      }

      activeStroke = {
        color: colorInput.value,
        width: Number(sizeInput.value),
        erase: modeInput.value === 'erase-part',
        points: [getPoint(event)]
      };
      strokes.push(activeStroke);
      drawStroke(activeStroke);
    });

    canvas.addEventListener('pointermove', function (event) {
      if (event.pointerId !== activePointerId) return;

      event.preventDefault();
      if (modeInput.value === 'erase-stroke') {
        eraseStrokeAt(getPoint(event));
        return;
      }
      if (!activeStroke) return;

      var previous = activeStroke.points[activeStroke.points.length - 1];
      var point = getPoint(event);
      activeStroke.points.push(point);

      context.save();
      context.globalCompositeOperation = activeStroke.erase ? 'destination-out' : 'source-over';
      context.strokeStyle = activeStroke.color;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      drawSegment(activeStroke, previous, point);
      context.restore();
    });

    function finishStroke(event) {
      if (event.pointerId === activePointerId) {
        activeStroke = null;
        activePointerId = null;
      }
    }

    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);

    sizeInput.addEventListener('input', function () {
      sizeLabel.textContent = sizeInput.value + ' px';
    });

    modeInput.addEventListener('change', updateModeStatus);

    clearButton.addEventListener('click', function () {
      strokes = [];
      redraw();
      status.textContent = 'ล้างเส้นทั้งหมดแล้ว';
    });

    saveButton.addEventListener('click', function () {
      canvas.toBlob(function (blob) {
        if (!blob) {
          status.textContent = 'บันทึกภาพไม่สำเร็จ กรุณาลองอีกครั้ง';
          console.error('Unable to export the drawing canvas.');
          return;
        }

        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'page-annotations.png';
        link.click();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        status.textContent = 'ส่งออกเส้นที่วาดเป็น PNG แล้ว';
      }, 'image/png');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-pressed') === 'true') {
        setDrawingMode(false);
      }
    });

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
  }

  document.addEventListener('DOMContentLoaded', initChapterJump);
  document.addEventListener('DOMContentLoaded', initDrawingOverlay);
  window.initSimulator = initSimulator;
  window.initQuiz = initQuiz;
})();
