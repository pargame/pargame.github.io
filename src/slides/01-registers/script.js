let currentSlide = 1;
const totalSlides = 5;

// Slide Navigation
function updateSlide() {
    // Stop any ongoing animations/auto-play when changing slides
    stopAutoPlay();

    document.querySelectorAll('.slide').forEach((s, idx) => {
        s.classList.toggle('active', (idx + 1) === currentSlide);
    });
    document.getElementById('slideIndicator').innerText = `Slide ${currentSlide} / ${totalSlides}`;
    document.getElementById('prevSlideBtn').disabled = (currentSlide === 1);
    document.getElementById('nextSlideBtn').disabled = (currentSlide === totalSlides);

    if (currentSlide === 5 && currentSimIndex < 0) {
        renderSimState(0, false);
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

// ==========================================
// PACKET ANIMATION UTILITY
// ==========================================
function getStageCenter(stageId, elId) {
    const stage = document.getElementById(stageId);
    const el = document.getElementById(elId);
    if (!stage || !el) return { x: 0, y: 0 };
    const sRect = stage.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    return {
        x: (eRect.left + eRect.width / 2) - sRect.left,
        y: (eRect.top + eRect.height / 2) - sRect.top
    };
}

function launchFloatingPacket(packetId, stageId, fromId, toId, text, bg, color, onComplete) {
    const p = document.getElementById(packetId);
    if (!p) return;
    const from = getStageCenter(stageId, fromId);
    const to = getStageCenter(stageId, toId);

    p.style.transition = 'none';
    p.style.left = from.x + 'px';
    p.style.top = from.y + 'px';
    p.style.background = bg;
    p.style.color = color;
    p.innerText = text;
    p.style.opacity = '0';
    void p.offsetWidth; // Force reflow

    p.style.transition = 'left 0.65s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.65s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s ease';
    p.style.opacity = '1';
    p.style.left = to.x + 'px';
    p.style.top = to.y + 'px';

    setTimeout(() => {
        p.style.transition = 'opacity 0.2s ease';
        p.style.opacity = '0';
        if (onComplete) onComplete();
    }, 650);
}

// ==========================================
// SLIDE 5: LIVE SIMULATOR ENGINE (Step 0 ~ 6)
// ==========================================
let currentSimIndex = 0;
let isAutoPlaying = false;
let autoPlayTimer = null;

const simSteps = [
    {
        line: "line-main",
        pc: "▶ @1000",
        lr: "대기 (@0)",
        w0: "0",
        w1: "0",
        fromId: "line-main",
        toId: "regbox-pc",
        packetText: "Entry",
        packetBg: "var(--d-blue)",
        packetColor: "var(--d-sunken)",
        glowTarget: "regbox-pc",
        glowClass: "glow-blue",
        desc: "진입점(Step 0): 프로그램 진입점 _main 머리에 도달했습니다. PC는 첫 번째 기계어 번지(@1000)를 가리킵니다."
    },
    {
        line: "line-0",
        pc: "▶ @1004",
        lr: "대기 (@0)",
        w0: "5",
        w1: "0",
        fromId: "line-0",
        toId: "regbox-w0",
        packetText: "5",
        packetBg: "var(--d-green)",
        packetColor: "var(--d-sunken)",
        glowTarget: "regbox-w0",
        glowClass: "glow-green",
        desc: "1단계: `mov w0, #5` 실행! 상수 5가 W0 레지스터에 기록되고, PC는 다음 명령어 번지(@1004)로 4바이트 전진합니다."
    },
    {
        line: "line-1",
        pc: "▶ @1008",
        lr: "대기 (@0)",
        w0: "5",
        w1: "7",
        fromId: "line-1",
        toId: "regbox-w1",
        packetText: "7",
        packetBg: "var(--d-amber)",
        packetColor: "var(--d-sunken)",
        glowTarget: "regbox-w1",
        glowClass: "glow-amber",
        desc: "2단계: `mov w1, #7` 실행! 두 번째 인자 7이 W1 레지스터에 기록되고, PC는 @1008로 전진합니다."
    },
    {
        line: "line-2",
        pc: "▶ @2000",
        lr: "▶ @1012",
        w0: "5",
        w1: "7",
        fromId: "line-2",
        toId: "regbox-lr",
        packetText: "LR ⇦ @1012",
        packetBg: "var(--d-blue)",
        packetColor: "var(--d-sunken)",
        glowTarget: "regbox-lr",
        glowClass: "glow-blue",
        desc: "3단계: `bl _add_numbers` 함수 호출! 복귀 주소(@1012)가 LR(X30)에 보관되고, PC는 함수 시작 번지(@2000)로 점프합니다."
    },
    {
        line: "line-6",
        pc: "▶ @2004",
        lr: "▶ @1012",
        w0: "12",
        w1: "7",
        fromId: "line-6",
        toId: "regbox-w0",
        packetText: "12 (5+7)",
        packetBg: "var(--d-green)",
        packetColor: "var(--d-sunken)",
        glowTarget: "regbox-w0",
        glowClass: "glow-green",
        desc: "4단계: `add w0, w0, w1` ALU 덧셈! W0(5) + W1(7) = 12 결과가 반환값 레지스터 W0에 저장됩니다."
    },
    {
        line: "line-7",
        pc: "▶ @1012",
        lr: "▶ @1012",
        w0: "12",
        w1: "7",
        fromId: "regbox-lr",
        toId: "regbox-pc",
        packetText: "PC ⇦ @1012",
        packetBg: "var(--d-rose)",
        packetColor: "#ffffff",
        glowTarget: "regbox-pc",
        glowClass: "glow-rose",
        desc: "5단계: `ret` 함수 복귀! LR에 저장되어 있던 복귀 주소 @1012를 PC에 다시 장착하여 호출자로 안전하게 복귀합니다."
    },
    {
        line: "line-3",
        pc: "▶ @1016",
        lr: "▶ @1012",
        w0: "12",
        w1: "7",
        fromId: "regbox-w0",
        toId: "stack-slot-sp8",
        packetText: "12 (결과)",
        packetBg: "var(--d-purple)",
        packetColor: "var(--d-sunken)",
        glowTarget: "stack-slot-sp8",
        glowClass: "glow-purple",
        desc: "6단계: `str w0, [sp, #8]` 스택 저장! 반환값 12가 스택 프레임 @8008 번지에 영구 저장되었습니다! 전체 사이클 완료."
    }
];

function clearSimGlows() {
    ['regbox-pc', 'regbox-lr', 'regbox-w0', 'regbox-w1', 'regbox-sp', 'stack-slot-sp8', 'stack-slot-sp0'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.remove('glow-blue', 'glow-green', 'glow-amber', 'glow-purple', 'glow-rose');
        }
    });
}

function updateSimButtons() {
    const nextBtn = document.getElementById('simNextBtn');
    if (!nextBtn) return;
    if (currentSimIndex === simSteps.length - 1) {
        nextBtn.innerHTML = '🔄 처음부터 다시 (Step 0)';
        nextBtn.style.background = '#0d9488';
    } else {
        nextBtn.innerHTML = '▶ 다음 명령어 (Next)';
        nextBtn.style.background = '#0284c7';
    }
}

function renderSimState(idx, triggerPacket = true) {
    clearSimGlows();
    document.querySelectorAll('.code-line').forEach(l => l.classList.remove('current'));

    const slotSp8 = document.getElementById('slot-sp8-val');

    if (idx < 0) {
        currentSimIndex = -1;
        document.getElementById('sim-pc').innerText = "▶ @1000";
        document.getElementById('sim-lr').innerText = "대기 (@0)";
        document.getElementById('sim-w0').innerText = "0";
        document.getElementById('sim-w1').innerText = "0";
        if (slotSp8) {
            slotSp8.innerText = "(비어있음 @8008)";
            slotSp8.style.color = "var(--text-sub)";
            slotSp8.style.borderStyle = "dashed";
        }
        document.getElementById('sim-desc').innerText = "[시뮬레이션 대기] [다음 명령어 (Next)] 또는 [Enter]/[↓] 키를 누르면 _main 진입점(Step 0)부터 시작합니다.";
        updateSimButtons();
        return;
    }

    currentSimIndex = idx;
    const s = simSteps[idx];
    const targetLine = document.getElementById(s.line);
    if (targetLine) targetLine.classList.add('current');

    document.getElementById('sim-pc').innerText = s.pc;
    document.getElementById('sim-lr').innerText = s.lr;
    document.getElementById('sim-w0').innerText = s.w0;
    document.getElementById('sim-w1').innerText = s.w1;
    document.getElementById('sim-desc').innerText = s.desc;

    // Stack slot update (idx 6: str w0, [sp, #8])
    if (idx === simSteps.length - 1) {
        if (slotSp8) {
            slotSp8.innerText = "12 (값 저장됨)";
            slotSp8.style.color = "var(--accent-green)";
            slotSp8.style.borderStyle = "solid";
        }
    } else {
        if (slotSp8) {
            slotSp8.innerText = "(비어있음 @8008)";
            slotSp8.style.color = "var(--text-sub)";
            slotSp8.style.borderStyle = "dashed";
        }
    }

    updateSimButtons();

    if (triggerPacket && s.fromId && s.toId && idx > 0) {
        launchFloatingPacket('sim-packet', 's5-sim-grid', s.fromId, s.toId, s.packetText, s.packetBg, s.packetColor, () => {
            const glowEl = document.getElementById(s.glowTarget);
            if (glowEl) glowEl.classList.add(s.glowClass);
        });
    } else {
        const glowEl = document.getElementById(s.glowTarget);
        if (glowEl) glowEl.classList.add(s.glowClass);
    }
}

function nextStep() {
    stopAutoPlay();
    if (currentSimIndex < simSteps.length - 1) {
        renderSimState(currentSimIndex + 1, true);
    } else {
        renderSimState(0, false);
    }
}

function prevStep() {
    stopAutoPlay();
    if (currentSimIndex > 0) {
        renderSimState(currentSimIndex - 1, false);
    } else if (currentSimIndex === 0) {
        renderSimState(0, false);
    }
}

function resetSim() {
    stopAutoPlay();
    renderSimState(0, false);
}

// Auto-play feature
function toggleAutoPlay() {
    if (isAutoPlaying) {
        stopAutoPlay();
    } else {
        startAutoPlay();
    }
}

function startAutoPlay() {
    isAutoPlaying = true;
    const btn = document.getElementById('simAutoBtn');
    if (btn) {
        btn.innerText = '⏸ 일시 정지';
        btn.style.background = '#b45309';
    }

    if (currentSimIndex >= simSteps.length - 1 || currentSimIndex < 0) {
        renderSimState(0, false);
    } else {
        renderSimState(currentSimIndex + 1, true);
    }

    runAutoPlayLoop();
}

function runAutoPlayLoop() {
    if (!isAutoPlaying) return;
    autoPlayTimer = setTimeout(() => {
        if (!isAutoPlaying) return;
        if (currentSimIndex < simSteps.length - 1) {
            renderSimState(currentSimIndex + 1, true);
            runAutoPlayLoop();
        } else {
            stopAutoPlay();
        }
    }, 1400);
}

function stopAutoPlay() {
    isAutoPlaying = false;
    if (autoPlayTimer) {
        clearTimeout(autoPlayTimer);
        autoPlayTimer = null;
    }
    const btn = document.getElementById('simAutoBtn');
    if (btn) {
        btn.innerText = '▶▶ 자동 재생';
        btn.style.background = '#059669';
    }
}

// ==========================================
// KEYBOARD EVENT LISTENER
// ==========================================
window.addEventListener('keydown', (e) => {
    // Simulator controls when on Slide 5
    if (currentSlide === 5) {
        if (e.key === 'Enter' || e.key === 'ArrowDown') {
            e.preventDefault();
            nextStep();
            return;
        } else if (e.key === 'ArrowUp' || e.key === 'Backspace') {
            e.preventDefault();
            prevStep();
            return;
        } else if (e.key === 'r' || e.key === 'R') {
            e.preventDefault();
            resetSim();
            return;
        } else if (e.key === 'p' || e.key === 'P') {
            e.preventDefault();
            toggleAutoPlay();
            return;
        }
    }

    // General Slide Navigation
    if (e.key === 'ArrowRight' || e.key === ' ') {
        if (currentSlide < totalSlides) {
            e.preventDefault();
            nextSlide();
        }
    } else if (e.key === 'ArrowLeft') {
        if (currentSlide > 1) {
            e.preventDefault();
            prevSlide();
        }
    }
});

// Initialize Slide 5 to Step 0 by default
renderSimState(0, false);
