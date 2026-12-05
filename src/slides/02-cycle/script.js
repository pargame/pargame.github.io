let currentSlide = 1;
const totalSlides = 3;
let cycleStep = 0;
let cycleAutoTimer = null;
let packetTimer = null;

function updateSlide() {
    stopCycleAuto();
    if (packetTimer) {
        clearTimeout(packetTimer);
        packetTimer = null;
    }
    const p = document.getElementById('sim-packet');
    if (p) {
        p.style.transition = 'none';
        p.style.opacity = '0';
    }
    document.querySelectorAll('.slide').forEach((s, idx) => {
        s.classList.toggle('active', (idx + 1) === currentSlide);
    });
    document.getElementById('slideIndicator').innerText = `Slide ${currentSlide} / ${totalSlides}`;
    document.getElementById('prevSlideBtn').disabled = (currentSlide === 1);
    document.getElementById('nextSlideBtn').disabled = (currentSlide === totalSlides);

    if (currentSlide === 3) {
        renderCycle();
    }
}

function nextSlide() {
    if (currentSlide < totalSlides) {
        currentSlide++;
        updateSlide();
    }
}

function prevSlide() {
    if (currentSlide > 1) {
        currentSlide--;
        updateSlide();
    }
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
        nextSlide();
    } else if (e.key === 'ArrowLeft') {
        prevSlide();
    } else if (currentSlide === 3) {
        if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
            e.preventDefault();
            nextCycleStep();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            prevCycleStep();
        } else if (e.key.toLowerCase() === 'p') {
            toggleCycleAuto();
        } else if (e.key.toLowerCase() === 'r') {
            resetCycle();
        }
    }
});

function clearHwHighlights() {
    document.querySelectorAll('.hw-node').forEach(n => n.classList.remove('active-node'));
    document.querySelectorAll('.step-mini-card').forEach(c => c.classList.remove('current'));
    for (let i = 1; i <= 4; i++) {
        const p = document.getElementById(`step-pill-${i}`);
        if (p) {
            p.innerText = "대기";
            p.style.color = "var(--text-sub)";
        }
    }
}

function renderCycle(triggerPacket = false) {
    clearHwHighlights();

    const anchor = document.getElementById('sim-anchor');
    const clockMeter = document.getElementById('sim-clock-meter');
    const badge = document.getElementById('sim-badge');
    const desc = document.getElementById('sim-desc');
    const valPc = document.getElementById('val-pc');
    const valDec = document.getElementById('val-dec');
    const valAlu = document.getElementById('val-alu');
    const valSlotW0 = document.getElementById('val-slot-w0');
    const slotW0Card = document.getElementById('slot-w0');
    const nextBtn = document.getElementById('sim-next-btn');

    if (cycleStep === 0) {
        anchor.innerText = "대기 중: [다음 단계]를 눌러 1단계 FETCH를 시작하세요";
        clockMeter.innerText = "⚡ CLOCK PULSE: STANDBY";
        clockMeter.style.color = "var(--text-sub)";
        clockMeter.style.borderColor = "var(--card-border)";
        badge.innerText = "READY";
        badge.style.background = "#0284c7";
        badge.style.color = "#ffffff";
        valPc.innerHTML = '<span class="addr-chip addr-code">@1000</span>';
        valDec.innerText = "대기 중";
        valAlu.innerText = "대기 중";
        if (valSlotW0) {
            valSlotW0.innerText = "W0 = 0";
            valSlotW0.style.color = "var(--text-sub)";
        }
        if (slotW0Card) {
            slotW0Card.style.borderColor = "var(--card-border)";
            slotW0Card.style.background = "color-mix(in srgb, var(--d-ink) 4%, transparent)";
        }
        desc.innerText = "PC가 1,000번지(@1000)를 가리키고 있습니다. 다음 단계에서 L1 캐시로부터 기계어를 인출합니다.";
        nextBtn.innerHTML = "▶ 다음 단계 (Next)";
    } else if (cycleStep === 1) {
        document.getElementById('step-card-1').classList.add('current');
        document.getElementById('step-pill-1').innerText = "진행 중";
        document.getElementById('step-pill-1').style.color = "var(--accent-blue)";
        document.getElementById('node-pc').classList.add('active-node');
        document.getElementById('node-cache').classList.add('active-node');

        anchor.innerText = "1단계: FETCH (인출) - PC @1000에서 기계어 인출 & PC는 @1004로 전진!";
        clockMeter.innerText = "⚡ CLOCK PULSE: CYCLE #1 (0.25ns)";
        clockMeter.style.color = "var(--accent-rose)";
        clockMeter.style.borderColor = "color-mix(in srgb, var(--d-rose) 50%, transparent)";
        badge.innerText = "FETCH";
        badge.style.background = "var(--accent-rose)";
        badge.style.color = "var(--d-on-accent)";
        valPc.innerHTML = '<span class="addr-chip addr-code">@1004 (전진)</span>';
        valDec.innerText = "0x0B020020 수신";
        if (valSlotW0) {
            valSlotW0.innerText = "W0 = 0";
            valSlotW0.style.color = "var(--text-sub)";
        }
        desc.innerText = "L1 캐시에서 기계어(0x0B020020)를 인출하고, PC는 다음 명령어를 가리키기 위해 4바이트 전진(@1004)했습니다.";
        nextBtn.innerHTML = "▶ 다음 단계 (Next)";
        if (triggerPacket) launchPacket('node-pc', 'node-cache', '인출', 'var(--d-rose)', '#fff');
    } else if (cycleStep === 2) {
        document.getElementById('step-card-2').classList.add('current');
        document.getElementById('step-pill-2').innerText = "진행 중";
        document.getElementById('step-pill-2').style.color = "var(--accent-amber)";
        document.getElementById('node-dec').classList.add('active-node');
        document.getElementById('node-reg').classList.add('active-node');

        anchor.innerText = "2단계: DECODE (해석) - ADD 연산 식별 & W1(15), W2(27) 값 판독";
        clockMeter.innerText = "⚡ CLOCK PULSE: CYCLE #2 (0.50ns)";
        clockMeter.style.color = "var(--accent-amber)";
        clockMeter.style.borderColor = "color-mix(in srgb, var(--d-amber) 50%, transparent)";
        badge.innerText = "DECODE";
        badge.style.background = "var(--accent-amber)";
        badge.style.color = "var(--d-on-accent)";
        valDec.innerHTML = '<span style="color:var(--accent-amber);">ADD W0, W1, W2</span>';
        valAlu.innerText = "입력 대기: 15, 27";
        if (valSlotW0) {
            valSlotW0.innerText = "W0 = 0";
            valSlotW0.style.color = "var(--text-sub)";
        }
        desc.innerText = "디코더가 비트를 분석하여 덧셈(ADD) 연산임을 확인하고, Register File에서 소스 피연산자 W1(15)과 W2(27)를 판독했습니다.";
        nextBtn.innerHTML = "▶ 다음 단계 (Next)";
        if (triggerPacket) launchPacket('node-cache', 'node-dec', '해석', 'var(--d-amber)', 'var(--d-on-accent)');
    } else if (cycleStep === 3) {
        document.getElementById('step-card-3').classList.add('current');
        document.getElementById('step-pill-3').innerText = "진행 중";
        document.getElementById('step-pill-3').style.color = "var(--accent-green)";
        document.getElementById('node-alu').classList.add('active-node');

        anchor.innerText = "3단계: EXECUTE (실행) - ALU 가산기 회로에서 15 + 27 = 42 연산 완료!";
        clockMeter.innerText = "⚡ CLOCK PULSE: CYCLE #3 (0.75ns)";
        clockMeter.style.color = "var(--accent-green)";
        clockMeter.style.borderColor = "color-mix(in srgb, var(--d-green) 50%, transparent)";
        badge.innerText = "EXECUTE";
        badge.style.background = "var(--accent-green)";
        badge.style.color = "var(--d-on-accent)";
        valAlu.innerHTML = '<span style="color:var(--accent-green); font-weight:800;">15 + 27 = 42</span>';
        if (valSlotW0) {
            valSlotW0.innerText = "W0 = 0";
            valSlotW0.style.color = "var(--text-sub)";
        }
        desc.innerText = "ALU의 가산 회로에 전기 신호가 인가되어 피연산자 15와 27의 덧셈 결과값 42가 계산되었습니다.";
        nextBtn.innerHTML = "▶ 다음 단계 (Next)";
        if (triggerPacket) launchPacket('node-reg', 'node-alu', '15 + 27', 'var(--d-green)', 'var(--d-on-accent)');
    } else {
        document.getElementById('step-card-4').classList.add('current');
        document.getElementById('step-pill-4').innerText = "완료";
        document.getElementById('step-pill-4').style.color = "var(--accent-purple)";
        document.getElementById('node-reg').classList.add('active-node');
        document.getElementById('node-alu').classList.add('active-node');

        anchor.innerText = "4단계: WRITEBACK (기록) - 결과값 42를 Register File(W0)에 저장 완료!";
        clockMeter.innerText = "⚡ CLOCK PULSE: CYCLE #4 (1.00ns)";
        clockMeter.style.color = "var(--accent-purple)";
        clockMeter.style.borderColor = "color-mix(in srgb, var(--d-purple) 50%, transparent)";
        badge.innerText = "WRITEBACK OK";
        badge.style.background = "var(--accent-purple)";
        badge.style.color = "var(--d-on-accent)";
        valAlu.innerHTML = '<span style="color:var(--accent-green); font-weight:800;">42 (피드백 출력)</span>';
        if (valSlotW0) {
            valSlotW0.innerHTML = '<span style="color:var(--accent-purple); font-weight:800;">W0 = 42 (래치됨)</span>';
        }
        if (slotW0Card) {
            slotW0Card.style.borderColor = "var(--accent-purple)";
            slotW0Card.style.background = "color-mix(in srgb, var(--d-purple) 15%, transparent)";
        }
        desc.innerText = "계산된 결과값 42가 피드백 버스를 통해 Register File 내부의 목적지 레지스터(W0)에 영구 기록(Latch)되었습니다. 1개 명령어 사이클이 완벽히 종료되었습니다!";
        nextBtn.innerHTML = "처음부터 다시 시작 ↺";
        if (triggerPacket) launchPacket('node-alu', 'node-reg', '피드백 버스: W0 ← 42', 'var(--d-purple)', 'var(--d-on-accent)');
    }

    document.getElementById('sim-prev-btn').disabled = (cycleStep === 0);
}

function jumpToStep(st) {
    cycleStep = st;
    renderCycle(true);
}

function nextCycleStep() {
    if (cycleStep < 4) {
        cycleStep++;
        renderCycle(true);
    } else {
        resetCycle();
    }
}

function prevCycleStep() {
    if (cycleStep > 0) {
        cycleStep--;
        renderCycle(false);
    }
}

function resetCycle() {
    stopCycleAuto();
    if (packetTimer) {
        clearTimeout(packetTimer);
        packetTimer = null;
    }
    const p = document.getElementById('sim-packet');
    if (p) {
        p.style.transition = 'none';
        p.style.opacity = '0';
    }
    cycleStep = 0;
    renderCycle(false);
}

function toggleCycleAuto() {
    if (cycleAutoTimer) {
        stopCycleAuto();
    } else {
        document.getElementById('sim-auto-btn').innerText = "⏸ 정지";
        cycleAutoTimer = setInterval(() => {
            nextCycleStep();
        }, 2200);
    }
}

function stopCycleAuto() {
    if (cycleAutoTimer) {
        clearInterval(cycleAutoTimer);
        cycleAutoTimer = null;
        document.getElementById('sim-auto-btn').innerText = "▶▶ 자동";
    }
}

function launchPacket(fromId, toId, text, bg, color) {
    if (packetTimer) {
        clearTimeout(packetTimer);
        packetTimer = null;
    }
    const p = document.getElementById('sim-packet');
    const stage = document.getElementById('hw-stage');
    const from = document.getElementById(fromId);
    const to = document.getElementById(toId);
    if (!p || !stage || !from || !to) return;

    const sRect = stage.getBoundingClientRect();
    const fRect = from.getBoundingClientRect();
    const tRect = to.getBoundingClientRect();

    const fromX = (fRect.left + fRect.width / 2) - sRect.left;
    const fromY = (fRect.top + fRect.height / 2) - sRect.top;
    const toX = (tRect.left + tRect.width / 2) - sRect.left;
    const toY = (tRect.top + tRect.height / 2) - sRect.top;

    p.style.transition = 'none';
    p.style.left = fromX + 'px';
    p.style.top = fromY + 'px';
    p.style.background = bg;
    p.style.color = color;
    p.innerText = text;
    p.style.opacity = '0';
    void p.offsetWidth;

    p.style.transition = 'left 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s ease';
    p.style.opacity = '1';
    p.style.left = toX + 'px';
    p.style.top = toY + 'px';

    packetTimer = setTimeout(() => {
        p.style.transition = 'opacity 0.2s ease';
        p.style.opacity = '0';
        packetTimer = null;
    }, 600);
}

window.addEventListener('load', () => {
    updateSlide();
});
