let currentSlide = 1;
const totalSlides = 4;
let simScenario = 0;
let simStep = 0;
let simAutoTimer = null;

const SCENARIOS = [
    {
        title: "표준 함수 호출",
        maxStep: 10,
        code: [
            { text: "// 1. main() ➔ calculate(10, 20) ➔ add(10, 20)", hint: "" },
            { text: "int main() {", hint: "// Step 0: 진입 (SP: @8000)" },
            { text: "    int x = 10, y = 20;", hint: "// Step 1: 지역 변수 초기화" },
            { text: "    int res = calculate(x, y);", hint: "// Step 2: 호출 / Step 9: 복귀" },
            { text: "    return 0;", hint: "// Step 10: main() 정상 종료" },
            { text: "}", hint: "" },
            { text: "int calculate(int a, int b) {", hint: "// Step 3: calculate 진입" },
            { text: "    int sum = add(a, b);", hint: "// Step 4: 호출 / Step 7: 복귀" },
            { text: "    return sum;", hint: "// Step 8: 반환문 도달" },
            { text: "}", hint: "" },
            { text: "int add(int p, int q) {", hint: "// Step 5: add 진입" },
            { text: "    return p + q;", hint: "// Step 6: 덧셈 및 반환 준비" },
            { text: "}", hint: "" }
        ]
    },
    {
        title: "무한 재귀 호출",
        maxStep: 6,
        code: [
            { text: "// 2. 탈출 조건(Base Case)이 누락된 무한 재귀 함수", hint: "" },
            { text: "void recurse(int count) {", hint: "// Step 2: 재귀 진입" },
            { text: "    int buf[16];", hint: "// 프레임당 64B 소모" },
            { text: "    // IF (count <= 0) RETURN;", hint: "// Step 3: 탈출 조건 누락!" },
            { text: "    recurse(count + 1);", hint: "// Step 4~6: 연속 호출 누적" },
            { text: "}", hint: "" },
            { text: "int main() {", hint: "// Step 0: 진입 (SP: @8000)" },
            { text: "    recurse(1);", hint: "// Step 1: 최초 호출문 도달" },
            { text: "    return 0;", hint: "" },
            { text: "}", hint: "" }
        ]
    },
    {
        title: "지역 변수 수명 & 댕글링 포인터",
        maxStep: 7,
        code: [
            { text: "// 3. 함수 반환 후 스택 지역 변수 주소 반환 버그", hint: "" },
            { text: "int* get_dangling() {", hint: "// Step 2: 함수 진입" },
            { text: "    int local_val = 42;", hint: "// Step 3: 지역 변수 할당" },
            { text: "    return &local_val;", hint: "// Step 4: 스택 주소 반환 (RET)" },
            { text: "}", hint: "" },
            { text: "int main() {", hint: "// Step 0: 진입 (SP: @8000)" },
            { text: "    int* ptr = get_dangling();", hint: "// Step 1: 호출 / Step 5: 복귀" },
            { text: "    other_function();", hint: "// Step 6: 새 프레임 할당 (오염)" },
            { text: "    printf(\"%d\", *ptr);", hint: "// Step 7: 오염된 역참조!" },
            { text: "}", hint: "" }
        ]
    }
];

function updateSlide() {
    simStopAuto();
    document.querySelectorAll('.slide').forEach((s, idx) => {
        s.classList.toggle('active', (idx + 1) === currentSlide);
    });
    document.getElementById('slideIndicator').innerText = `Slide ${currentSlide} / ${totalSlides}`;
    document.getElementById('prevSlideBtn').disabled = (currentSlide === 1);
    document.getElementById('nextSlideBtn').disabled = (currentSlide === totalSlides);

    if (currentSlide === 4) {
        simRender();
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

// Global Keydown Handler
window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
        nextSlide();
    } else if (e.key === 'ArrowLeft') {
        prevSlide();
    } else if (currentSlide === 4) {
        if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
            e.preventDefault();
            simNext();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            simPrev();
        } else if (e.key.toLowerCase() === 'p') {
            simToggleAuto();
        } else if (e.key.toLowerCase() === 'r') {
            simReset();
        }
    }
});

// ==========================================
// SLIDE 4 SIMULATOR ENGINE
// ==========================================
function simSetScenario(sc) {
    simScenario = sc;
    document.querySelectorAll('#slide-4 .btn-scenario').forEach((b, idx) => {
        b.classList.toggle('active', idx === sc);
    });
    simReset();
}

function simRenderCodeView(activeLineIdx) {
    const view = document.getElementById('sim-code-view');
    const lines = SCENARIOS[simScenario].code;
    view.innerHTML = lines.map((item, idx) => {
        const isCurr = (idx === activeLineIdx);
        const lineText = (typeof item === 'string') ? item : item.text;
        const lineHint = (typeof item === 'string') ? '' : (item.hint || '');

        let codeHtml = escapeHtml(lineText);
        if (codeHtml.trim().startsWith('//')) {
            codeHtml = `<span class="tok-comment">${codeHtml}</span>`;
        } else {
            codeHtml = codeHtml.replace(/\b(int|void|return)\b/g, '<span class="tok-kw">$1</span>');
            codeHtml = codeHtml.replace(/\b(main|calculate|add|recurse|get_dangling|other_function|printf)\b(?=\s*\()/g, '<span class="tok-fn">$1</span>');
            codeHtml = codeHtml.replace(/\b(\d+)\b/g, '<span class="tok-num">$1</span>');
        }

        const numHtml = `<span class="code-num">${idx + 1}</span>`;
        const hintHtml = lineHint ? `<span class="code-hint">${escapeHtml(lineHint)}</span>` : '';
        const activeTag = isCurr ? `<span class="code-active-tag">▶ CURRENT</span>` : '';

        return `<div class="code-line ${isCurr ? 'current' : ''}">
            ${numHtml}
            <span class="code-text">${codeHtml}</span>
            ${hintHtml}
            ${activeTag}
        </div>`;
    }).join('');
}

function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function simRender() {
    const anchor = document.getElementById('sim-anchor');
    const badge = document.getElementById('sim-badge');
    const regPc = document.getElementById('reg-pc');
    const regSp = document.getElementById('reg-sp');
    const regFp = document.getElementById('reg-fp');
    const regLr = document.getElementById('reg-lr');
    const regRetTag = document.getElementById('reg-ret-tag');
    const regSubTitle = document.getElementById('reg-sub-title');
    const desc = document.getElementById('sim-desc');
    const rack = document.getElementById('stack-rack');
    const usage = document.getElementById('stack-usage-badge');
    const overlay = document.getElementById('overflow-overlay');
    const rackWrap = document.getElementById('stack-rack-wrap');
    const guardLine = document.querySelector('.guard-line');

    overlay.classList.remove('active');
    rackWrap.classList.remove('shake');
    if (regRetTag) regRetTag.style.display = 'none';
    if (regSubTitle) regSubTitle.style.display = 'inline';

    // 가드 라인 주소 동적 동기화 (모든 시나리오 @7200 일관성 유지)
    if (guardLine) {
        guardLine.innerHTML = '<span>🛡️ GUARD PAGE LIMIT (@7200)</span><span>[접근 금지 하드웨어 보호선]</span>';
    }

    if (simScenario === 0) {
        // Scenario 0: Standard Call Pipeline (Step 0 ~ 10, maxStep: 10)
        if (simStep === 0) {
            // ★ Step 0: main() 머리 (프로그램 시작 진입점)
            simRenderCodeView(1);
            anchor.innerText = "[Step 0] 프로그램 시작: 진입점 main() 실행 및 스택 프레임 생성 (SP: @8000)";
            badge.innerText = "MAIN INIT";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1000</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "프로그램 진입점 main()이 가장 먼저 시작되어 OS로부터 @8000 번지를 스택 시작점으로 할당받았습니다. 지역 변수 초기화를 준비합니다.";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000)";
            rack.innerHTML = `
                <div class="stack-frame-box">
                    <div class="frame-bar">
                        <span>📦 FRAME: main() [프로그램 시작 진입점]</span>
                        <span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Saved FP</span><span>None (OS)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Next</span><span>변수 x, y 초기화 대기</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span style="color:var(--accent-blue);">정상 실행 중</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 1) {
            // ★ Step 1: 지역 변수 x=10, y=20 초기화
            simRenderCodeView(2);
            anchor.innerText = "[Step 1] main() 지역 변수 x=10, y=20 스택 프레임에 초기화";
            badge.innerText = "LOCAL INIT";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1008</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "main()의 지역 변수 x=10, y=20이 스택 프레임의 오프셋 위치에 저장되었습니다.";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000)";
            rack.innerHTML = `
                <div class="stack-frame-box">
                    <div class="frame-bar">
                        <span>📦 FRAME: main()</span>
                        <span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Local [x]</span><span class="val-card">10</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Local [y]</span><span class="val-card">20</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span>초기화 완료</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 2) {
            // ★ Step 2: calculate(x, y) 호출문 도달 (CALL 직전)
            simRenderCodeView(3);
            anchor.innerText = "[Step 2] calculate(x, y) 호출문 도달 ➔ CALL 실행 준비 (PC: @1016)";
            badge.innerText = "CALL PREPARE";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1016</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "main()에서 calculate(x, y)를 호출하기 직전입니다. 인자 x(10), y(20)를 레지스터에 준비합니다. 아직 CALL이 실행되기 전이므로 스택에는 main() 프레임 1개만 존재합니다.";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000 - CALL 직전)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="border-color: #0284c7;">
                    <div class="frame-bar">
                        <span>📦 FRAME: main() [CALL @1016 직전]</span>
                        <span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Local [x, y]</span><span>10, 20</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Next Action</span><span style="color:var(--accent-blue);">CALL calculate ⚡</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 3) {
            // ★ Step 3: calculate 진입 및 새 프레임 할당
            simRenderCodeView(6);
            anchor.innerText = "[Step 3] calculate() 진입 ➔ 새 스택 프레임 생성 (SP: @8000 ➔ @7936)";
            badge.innerText = "ENTER CALC";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1028</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7936</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7968</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1020</span>";
            desc.innerText = "CALL 명령어가 실행되어 복귀 주소(@1020)와 이전 FP(@8000)를 저장하고 SP를 @7936으로 64바이트 내려 calculate()의 새 프레임을 스택에 배정했습니다!";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7936)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.7;">
                    <div class="frame-bar"><span>📦 FRAME: main()</span><span class="addr-chip addr-stack">FP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Local [x, y]</span><span>10, 20</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span style="color:var(--text-sub);">함수 호출 대기</span></div>
                    </div>
                </div>
                <div class="stack-frame-box" style="border-color: var(--accent-amber); background: color-mix(in srgb, var(--d-amber) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-amber);">
                        <span>📦 FRAME: calculate(a=10, b=20) ⚡</span>
                        <span class="addr-chip addr-stack">FP: @7968 | SP: @7936</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1020</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Saved FP</span><span class="addr-chip addr-stack">@8000</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Args [a, b]</span><span>10, 20</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 4) {
            // ★ Step 4: calculate 내부에서 add(a, b) 호출문 도달
            simRenderCodeView(7);
            anchor.innerText = "[Step 4] calculate() 내부에서 add(a, b) 호출문 도달 (PC: @1040)";
            badge.innerText = "CALL PREPARE";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1040</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7936</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7968</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1020</span>";
            desc.innerText = "calculate() 함수 실행 도중 add(a, b) 호출문에 도달했습니다. 인자 a(10), b(20)를 전달하고 add()로 점프를 준비합니다.";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7936 - CALL 직전)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.6;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-amber); background: color-mix(in srgb, var(--d-amber) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-amber);">
                        <span>📦 FRAME: calculate() [CALL add 직전]</span>
                        <span class="addr-chip addr-stack">FP: @7968 | SP: @7936</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Next Action</span><span style="color:var(--accent-green);">CALL add ⚡</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Args to pass</span><span>10, 20</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 5) {
            // ★ Step 5: add 진입 및 3번째 스택 프레임 적재
            simRenderCodeView(10);
            anchor.innerText = "[Step 5] add() 진입 ➔ 3번째 스택 프레임 중첩 생성 (SP: @7872)";
            badge.innerText = "ENTER ADD";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1052</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7872</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7904</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1044</span>";
            desc.innerText = "add 함수 프레임이 스택 아래에 추가로 쌓였습니다. SP는 @7872까지 내려왔으며, add의 복귀 주소는 calculate의 다음 위치인 @1044입니다.";
            usage.innerText = "USAGE: 3 FRAMES (SP: @7872)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.5;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="opacity: 0.7;"><div class="frame-bar"><span>📦 calculate()</span><span class="addr-chip addr-stack">@7968</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-green); background: color-mix(in srgb, var(--d-green) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-green);">
                        <span>📦 FRAME: add(p=10, q=20) ⚡ (최상위)</span>
                        <span class="addr-chip addr-stack">FP: @7904 | SP: @7872</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1044</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Saved FP</span><span class="addr-chip addr-stack">@7968</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Args [p, q]</span><span>10, 20</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 6) {
            // ★ Step 6: add 덧셈 연산 및 반환 준비
            simRenderCodeView(11);
            if (regRetTag) { regRetTag.innerText = "[반환 레지스터 X0 = 30 적재 완료]"; regRetTag.style.display = "inline-block"; }
            if (regSubTitle) regSubTitle.style.display = "none";
            anchor.innerText = "[Step 6] add() 계산 완료: 10 + 20 = 30 ➔ 반환 레지스터(X0)에 적재 및 RET 준비";
            badge.innerText = "RETURN STMT";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1056</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7872</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7904</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1044</span>";
            desc.innerText = "p(10) + q(20) = 30 덧셈을 수행하고 결과값 30을 반환 레지스터(X0)에 담았습니다. RET 명령어로 복귀할 준비를 마쳤습니다.";
            usage.innerText = "USAGE: 3 FRAMES (SP: @7872 - return 연산)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.5;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="opacity: 0.7;"><div class="frame-bar"><span>📦 calculate()</span><span class="addr-chip addr-stack">@7968</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-amber); background: color-mix(in srgb, var(--d-amber) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-amber);">
                        <span>📦 FRAME: add() [return 30 준비]</span>
                        <span class="addr-chip addr-stack">FP: @7904 | SP: @7872</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">p + q 연산결과</span><span class="val-card" style="color:var(--accent-green);">30</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">반환 레지스터(X0)</span><span style="color:var(--accent-green); font-weight:800;">30 적재</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1044</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 7) {
            // ★ Step 7: add RET 실행 ➔ add 프레임 팝! calculate 복귀
            simRenderCodeView(7);
            anchor.innerText = "[Step 7] add() 반환(RET) 실행 ➔ add 프레임 팝, calculate() @1044 복귀!";
            badge.innerText = "RET ADD (POP)";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1044</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7936</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7968</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1020</span>";
            desc.innerText = "add 함수의 RET가 실행되어 SP가 @7936으로 복구되고 add 프레임이 즉각 소멸(Pop)되었습니다! calculate는 결과값 30을 sum에 받아 자신의 return을 준비합니다.";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7936)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.8;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-amber); background: color-mix(in srgb, var(--d-amber) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-amber);">
                        <span>📦 FRAME: calculate() [sum = 30 수신, 반환 대기]</span>
                        <span class="addr-chip addr-stack">FP: @7968 | SP: @7936</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1020</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Saved FP</span><span class="addr-chip addr-stack">@8000</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">sum (x0)</span><span class="val-card">30</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 8) {
            // ★ Step 8: calculate의 return sum; 실행
            simRenderCodeView(8);
            if (regRetTag) { regRetTag.innerText = "[반환 레지스터 X0 = 30 적재 완료]"; regRetTag.style.display = "inline-block"; }
            if (regSubTitle) regSubTitle.style.display = "none";
            anchor.innerText = "[Step 8] calculate()의 return sum; 실행 ➔ 결과값 30을 X0에 담고 main 복귀 준비";
            badge.innerText = "RETURN STMT";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1048</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7936</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7968</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1020</span>";
            desc.innerText = "calculate() 함수가 return sum; 문을 실행하여 결과값 30을 X0에 싣고 main()으로 복귀할 준비를 마쳤습니다.";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7936 - return 실행)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.8;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-amber); background: color-mix(in srgb, var(--d-amber) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-amber);">
                        <span>📦 FRAME: calculate() [return 30 준비]</span>
                        <span class="addr-chip addr-stack">FP: @7968 | SP: @7936</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">반환 레지스터(X0)</span><span style="color:var(--accent-green); font-weight:800;">30 적재</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1020</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 9) {
            // ★ Step 9: calculate RET 실행 ➔ calculate 프레임 POP! main 복귀 완료
            simRenderCodeView(3);
            anchor.innerText = "[Step 9] calculate() 반환 ➔ calculate 프레임 팝, main() @1020 복귀 완료!";
            badge.innerText = "RET CALC (POP)";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1020</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "calculate 함수도 반환되어 calculate 프레임이 정리되었습니다. main()의 복귀 주소(@1020)로 돌아왔으며 SP와 FP가 원래의 @8000으로 완전 복구되었습니다.";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="border-color: var(--accent-green); background: color-mix(in srgb, var(--d-green) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-green);">
                        <span>📦 FRAME: main() [계산 완료: res = 30]</span>
                        <span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Local [x, y]</span><span>10, 20</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Result [res]</span><span class="val-card" style="color:var(--accent-green);">30</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span style="color:var(--accent-green);">정상 복귀 완료</span></div>
                    </div>
                </div>
            `;
        } else {
            // ★ Step 10: main() return 0; 종료
            simRenderCodeView(4);
            anchor.innerText = "[Step 10] main() return 0; 종료: 콜 스택 라이프사이클 완료";
            badge.innerText = "ALL COMPLETED";
            badge.style.background = "var(--accent-green)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1024</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "main()이 최종 0을 반환하며 전체 실행 사이클을 완수했습니다. [처음부터 다시] 버튼을 누르면 Step 0으로 자동 리셋되어 처음부터 다시 관찰할 수 있습니다.";
            usage.innerText = "USAGE: 1 FRAME (SUCCESS)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="border-color: var(--accent-green); background: color-mix(in srgb, var(--d-green) 12%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-green);">
                        <span>📦 FRAME: main() [성공적으로 완료]</span>
                        <span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Final Res</span><span class="val-card" style="color:var(--accent-green);">res = 30</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Return</span><span>0 (EXIT_SUCCESS)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Next</span><span>처음부터 다시 ↺</span></div>
                    </div>
                </div>
            `;
        }
    } else if (simScenario === 1) {
        // Scenario 1: Infinite Recursion & Stack Overflow (Step 0 ~ 6, maxStep: 6)
        if (simStep === 0) {
            // ★ Step 0: main() 머리 (프로그램 시작 진입점)
            simRenderCodeView(6);
            anchor.innerText = "[Step 0] 프로그램 시작: 진입점 main() 실행 및 스택 프레임 생성 (SP: @8000)";
            badge.innerText = "MAIN INIT";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1116</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "프로그램 진입점 main()이 시작되어 @8000 번지에 main의 스택 프레임이 생성되었습니다. 곧 recurse(1) 호출문으로 진입합니다.";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000)";
            rack.innerHTML = `
                <div class="stack-frame-box">
                    <div class="frame-bar"><span>📦 FRAME: main() [프로그램 시작 진입점]</span><span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Saved FP</span><span>None (OS)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Next Action</span><span>recurse(1) 호출문 진입</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span style="color:var(--accent-blue);">정상 실행 중</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 1) {
            // ★ Step 1: recurse(1) 최초 호출문 도달 (CALL 직전)
            simRenderCodeView(7);
            anchor.innerText = "[Step 1] main()에서 recurse(1) 최초 호출문 도달 (PC: @1120)";
            badge.innerText = "CALL PREPARE";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1120</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "main()이 recurse(1) 함수를 호출하기 직전입니다. 인자 count=1을 설정하고 함수 진입을 준비합니다.";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000 - CALL 직전)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="border-color: #0284c7;">
                    <div class="frame-bar"><span>📦 FRAME: main() [CALL recurse(1) 직전]</span><span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Next Action</span><span style="color:var(--accent-blue);">CALL recurse(1) ⚡</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 2) {
            // ★ Step 2: recurse(1) 함수 머리로 진입
            simRenderCodeView(1);
            anchor.innerText = "[Step 2] recurse(1) 함수 진입 ➔ 첫 번째 재귀 스택 프레임 생성 (SP: @7750)";
            badge.innerText = "RECURSE DEPTH 1";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1100</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7750</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7782</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1124</span>";
            desc.innerText = "recurse(1)이 호출되어 복귀 주소(@1124)를 저장하고 SP를 @7750으로 내려 첫 번째 재귀 프레임을 스택에 배정했습니다.";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7750)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity:0.7;"><div class="frame-bar"><span>📦 FRAME: main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-blue);">
                    <div class="frame-bar" style="color: var(--accent-blue);"><span>📦 recurse(count = 1)</span><span class="addr-chip addr-stack">SP: @7750</span></div>
                </div>
            `;
        } else if (simStep === 3) {
            // ★ Step 3: 탈출 조건 누락 확인
            simRenderCodeView(3);
            anchor.innerText = "[Step 3] 탈출 조건(Base Case) 누락 확인 ➔ 무조건 recurse(2) 재귀 호출로 직진";
            badge.innerText = "NO BASE CASE";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1104</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7750</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7782</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1124</span>";
            desc.innerText = "if (count <= 0) return; 같은 탈출 조건문이 누락되어 있어, 함수가 반환되지 못하고 다음 재귀 호출로 강제 직진합니다.";
            usage.innerText = "USAGE: 2 FRAMES (탈출 불가)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity:0.7;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-amber); background: color-mix(in srgb, var(--d-amber) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-amber);"><span>📦 recurse(count = 1) ⚠️ [탈출 조건 누락]</span><span class="addr-chip addr-stack">@7750</span></div>
                </div>
            `;
        } else if (simStep === 4) {
            // ★ Step 4: recurse(2), recurse(3) 연속 호출로 프레임 누적
            simRenderCodeView(4);
            anchor.innerText = "[Step 4] recurse(2), recurse(3) 연속 호출 ➔ 스택 프레임 계속 누적 (SP: @7500)";
            badge.innerText = "DEPTH ACCUM";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1108</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7500</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7532</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1112</span>";
            desc.innerText = "호출된 함수들이 하나도 반환(RET)되지 못한 채, 스택 아래로 새 프레임들이 계속 쌓여내려갑니다.";
            usage.innerText = "USAGE: 4 FRAMES (SP: @7500)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity:0.4;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="opacity:0.6;"><div class="frame-bar"><span>📦 recurse(count = 1)</span><span class="addr-chip addr-stack">@7750</span></div></div>
                <div class="stack-frame-box" style="opacity:0.8;"><div class="frame-bar"><span>📦 recurse(count = 2)</span><span class="addr-chip addr-stack">@7620</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-amber);"><div class="frame-bar" style="color:var(--accent-amber);"><span>📦 recurse(count = 3)</span><span class="addr-chip addr-stack">@7500</span></div></div>
            `;
        } else if (simStep === 5) {
            // ★ Step 5: 스택 한계선 Guard Page 코앞까지 근접
            simRenderCodeView(4);
            anchor.innerText = "[Step 5] 재귀 호출 계속 ➔ 스택 한계선 Guard Page(@7200) 직전 위험 도달 (SP: @7250)";
            badge.innerText = "LIMIT DANGER";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1108</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7250</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7282</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1112</span>";
            desc.innerText = "스택 포인터가 운영체제가 설정해 둔 보호 구역 경계선(@7200) 코앞까지 쫓아왔습니다!";
            usage.innerText = "USAGE: DANGER (SP: @7250)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity:0.3;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="opacity:0.5;"><div class="frame-bar"><span>📦 recurse(1 ~ 3)</span><span class="addr-chip addr-stack">@7500</span></div></div>
                <div class="stack-frame-box" style="opacity:0.8;"><div class="frame-bar"><span>📦 recurse(count = 4)</span><span class="addr-chip addr-stack">@7370</span></div></div>
                <div class="stack-frame-box" style="border-color: var(--accent-rose);"><div class="frame-bar" style="color:var(--accent-rose);"><span>📦 recurse(count = 5) ⚠️ 한계선 직전!</span><span class="addr-chip addr-stack">@7250</span></div></div>
            `;
        } else {
            // ★ Step 6: Guard Page 침범 ➔ SIGSEGV 크래시
            simRenderCodeView(4);
            anchor.innerText = "[Step 6] recurse(N) 호출 ➔ GUARD PAGE 침범! MMU 하드웨어 트랩 ➔ SIGSEGV 강제 종료";
            badge.innerText = "CRASH: SIGSEGV";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1108</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\" style=\"border-color:var(--accent-rose); color:var(--accent-rose);\">@7180 (LIMIT 돌파)</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7212</span>";
            desc.innerText = "스택 포인터가 @7200 경계를 돌파해 Guard Page를 침범했습니다! MMU 하드웨어가 즉각 Data Abort를 일으키고 OS가 SIGSEGV로 프로세스를 강제 종료했습니다. [처음부터 다시]를 누르면 Step 0으로 리셋됩니다.";
            usage.innerText = "STACK OVERFLOW (KILLED)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity:0.2;"><div class="frame-bar"><span>📦 main()</span><span class="addr-chip addr-stack">@8000</span></div></div>
                <div class="stack-frame-box" style="opacity:0.4;"><div class="frame-bar"><span>📦 recurse(1 ~ 4)</span><span class="addr-chip addr-stack">@7370</span></div></div>
                <div class="stack-frame-box" style="opacity:0.6;"><div class="frame-bar"><span>📦 recurse(count = 5)</span><span class="addr-chip addr-stack">@7250</span></div></div>
                <div class="stack-frame-box" style="border: 2px dashed var(--accent-rose); background: color-mix(in srgb, var(--d-rose) 30%, transparent);">
                    <div class="frame-bar" style="color:var(--accent-rose);"><span>💥 recurse(6) - GUARD PAGE 돌파!</span><span class="addr-chip addr-code">SP: @7180</span></div>
                </div>
            `;
            overlay.classList.add("active");
            rackWrap.classList.add("shake");
        }
    } else {
        // Scenario 2: Dangling Pointer (디버거 실행 흐름 8단계: Step 0 ~ 7)
        if (simStep === 0) {
            // Step 0: 프로그램 시작점 main() 머리
            simRenderCodeView(5);
            anchor.innerText = "[Step 0] 프로그램 시작: 진입점 main() 실행 및 스택 프레임 생성 (SP: @8000)";
            badge.innerText = "MAIN INIT";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1208</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "프로그램 진입점 main()이 가장 먼저 시작되어 @8000 번지에 main의 스택 프레임이 생성되었습니다.";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000)";
            rack.innerHTML = `
                <div class="stack-frame-box">
                    <div class="frame-bar"><span>📦 FRAME: main() [프로그램 시작 진입점]</span><span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Saved FP</span><span>None (OS)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Next</span><span>int* ptr 선언 대기</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span style="color:var(--accent-blue);">정상 실행 중</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 1) {
            // Step 1: main의 첫 실행문인 호출문 도달 (아직 호출 전)
            simRenderCodeView(6);
            anchor.innerText = "[Step 1] get_dangling() 함수 호출문 도달 ➔ 함수 진입(CALL) 준비";
            badge.innerText = "CALL PREPARE";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1208</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "main()의 첫 실행문인 get_dangling() 함수 호출문에 도달했습니다. CALL 명령어 실행을 준비하며 아직 스택은 main() 프레임 1개만 존재합니다.";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000 - CALL 직전)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="border-color: #0284c7;">
                    <div class="frame-bar"><span>📦 FRAME: main() [CALL 직전]</span><span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">ptr</span><span>선언됨 (초기화 대기)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Next Action</span><span style="color:var(--accent-blue);">CALL get_dangling ⚡</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 2) {
            // Step 2: get_dangling() 함수 머리로 진입
            simRenderCodeView(1);
            anchor.innerText = "[Step 2] get_dangling() 함수 진입 ➔ 새 스택 프레임 생성 (SP: @7950)";
            badge.innerText = "ENTER DANGLING";
            badge.style.background = "var(--accent-blue)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1200</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7950</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7970</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1212</span>";
            desc.innerText = "CALL이 실행되어 복귀 주소(LR: @1212)와 이전 FP(@8000)를 저장하고 SP를 @7950으로 내려 get_dangling의 새 프레임을 스택에 적재했습니다.";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7950)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.7;">
                    <div class="frame-bar"><span>📦 FRAME: main()</span><span class="addr-chip addr-stack">FP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">ptr</span><span>대기 중</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span style="color:var(--text-sub);">함수 호출 대기</span></div>
                    </div>
                </div>
                <div class="stack-frame-box" style="border-color: var(--accent-blue);">
                    <div class="frame-bar" style="color: var(--accent-blue);"><span>📦 FRAME: get_dangling() [함수 진입]</span><span class="addr-chip addr-stack">FP: @7970 | SP: @7950</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1212 (main 복귀)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Saved FP</span><span class="addr-chip addr-stack">@8000</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span style="color:var(--accent-blue);">프레임 생성</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 3) {
            // Step 3: 지역 변수 할당
            simRenderCodeView(2);
            anchor.innerText = "[Step 3] local_val = 42 스택 메모리(@7950)에 할당 완료";
            badge.innerText = "ALLOC LOCAL";
            badge.style.background = "#0284c7";
            badge.style.color = "#ffffff";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1202</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7950</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7970</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1212</span>";
            desc.innerText = "get_dangling 프레임 내부의 스택 번지(@7950)에 지역 변수 local_val = 42가 정상적으로 할당되었습니다.";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7950 - 변수 할당)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.7;">
                    <div class="frame-bar"><span>📦 FRAME: main()</span><span class="addr-chip addr-stack">FP: @8000</span></div>
                </div>
                <div class="stack-frame-box" style="border-color: #0284c7;">
                    <div class="frame-bar" style="color: var(--accent-blue);"><span>📦 FRAME: get_dangling() [local_val 할당]</span><span class="addr-chip addr-stack">FP: @7970 | SP: @7950</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">local_val (@7950)</span><span class="val-card">42</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1212</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span>할당 완료</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 4) {
            // Step 4: return &local_val; 실행
            simRenderCodeView(3);
            if (regRetTag) { regRetTag.innerText = "[반환 레지스터 X0 = @7950 적재 완료]"; regRetTag.style.display = "inline-block"; }
            if (regSubTitle) regSubTitle.style.display = "none";
            anchor.innerText = "[Step 4] return &local_val; 실행 ➔ 스택 주소(@7950)를 반환 레지스터(X0)에 적재!";
            badge.innerText = "RETURN STMT";
            badge.style.background = "var(--accent-amber)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1204</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7950</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7970</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1212</span>";
            desc.innerText = "함수가 return 문에 도달했습니다! 방금 할당한 지역 변수의 스택 주소(&local_val = @7950)를 반환값 레지스터(X0)에 싣고 반환(RET)을 준비합니다. 아직 프레임은 스택에 살아있습니다.";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7950 - return 문 실행)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.7;">
                    <div class="frame-bar"><span>📦 FRAME: main()</span><span class="addr-chip addr-stack">FP: @8000</span></div>
                </div>
                <div class="stack-frame-box" style="border-color: var(--accent-amber); background: color-mix(in srgb, var(--d-amber) 8%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-amber);"><span>📦 FRAME: get_dangling() ⚠️ [return &local_val; 실행 중]</span><span class="addr-chip addr-stack">FP: @7970 | SP: @7950</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">local_val (@7950)</span><span class="val-card">42</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">반환 레지스터 (X0)</span><span class="addr-chip addr-stack" style="color:var(--accent-amber); font-weight:800;">@7950 적재 완료</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1212</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 5) {
            // Step 5: main() 복귀 완료 & 댕글링 포인터 발생
            simRenderCodeView(6);
            anchor.innerText = "[Step 5] main() 복귀 완료 ➔ 프레임 팝(SP: @8000), ptr에 @7950 유령 주소 저장 (댕글링 포인터 발생!)";
            badge.innerText = "DANGLING POINTER";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1212</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "함수가 반환되어 SP가 @8000으로 즉시 복원되었습니다! get_dangling 프레임은 해제되었지만, main의 ptr에 레지스터 X0의 값(@7950)이 그대로 담겨 유령 주소를 가리키게 되었습니다(Dangling Pointer).";
            usage.innerText = "USAGE: 1 FRAME (SP: @8000 - 댕글링 포인터 발생)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="border-color: var(--accent-rose);">
                    <div class="frame-bar" style="color: var(--accent-rose);"><span>📦 FRAME: main() [복귀 완료]</span><span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">ptr</span><span style="color:var(--accent-rose); font-weight:800;">@7950 ⚠️ (Dangling)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Status</span><span style="color:var(--accent-rose);">위험: 소멸된 주소 가리킴</span></div>
                    </div>
                </div>
                <div class="stack-frame-box" style="border: 1px dashed var(--text-sub); background: color-mix(in srgb, var(--d-ink) 2%, transparent); opacity: 0.55;">
                    <div class="frame-bar" style="color: var(--text-sub);">
                        <span>👻 해제된 스택 잔상 (@7950) [SP 회수 완료]</span>
                        <span>[임의 재사용 대기]</span>
                    </div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">소멸된 local_val</span><span style="color:var(--accent-amber);">42 (수명 종료!)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">메모리 상태</span><span style="color:var(--text-sub);">무효 구역</span></div>
                    </div>
                </div>
            `;
        } else if (simStep === 6) {
            // Step 6: other_function() 호출로 스택 오염
            simRenderCodeView(7);
            anchor.innerText = "[Step 6] other_function() 호출 ➔ 방금 해제된 스택 자리(@7950)를 새 프레임이 덮어씀!";
            badge.innerText = "STACK OVERWRITTEN";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1216</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@7940</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@7960</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">@1220</span>";
            desc.innerText = "새 함수 other_function()이 호출되면서 방금 해제되었던 스택 자리(@7950)를 새 프레임이 덮어썼습니다! local_val이 있던 자리에 dummy=9999가 기록됩니다.";
            usage.innerText = "USAGE: 2 FRAMES (SP: @7940 - 메모리 오염)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="opacity: 0.7;">
                    <div class="frame-bar"><span>📦 FRAME: main()</span><span class="addr-chip addr-stack">FP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">ptr</span><span style="color:var(--accent-rose);">@7950 (오염 예정)</span></div>
                    </div>
                </div>
                <div class="stack-frame-box" style="border-color: var(--accent-rose); background: color-mix(in srgb, var(--d-rose) 10%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-rose);"><span>📦 FRAME: other_function() 💥 [스택 덮어쓰기]</span><span class="addr-chip addr-stack">FP: @7960 | SP: @7940</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">덮어써진 @7950 자리</span><span class="val-card" style="color:var(--accent-rose); font-weight:800;">dummy = 9999 (변질됨!)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">Return Addr</span><span class="addr-chip addr-code">@1220</span></div>
                    </div>
                </div>
            `;
        } else {
            // Step 7: *ptr 역참조로 오염된 값 읽기
            simRenderCodeView(8);
            anchor.innerText = "[Step 7] main()에서 *ptr 역참조 ➔ 42가 아닌 변질된 9999 출력! (치명적 메모리 오염)";
            badge.innerText = "CORRUPTED DEREF";
            badge.style.background = "var(--accent-rose)";
            badge.style.color = "var(--d-on-accent)";
            regPc.innerHTML = "<span class=\"addr-chip addr-code\">@1220</span>";
            regSp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regFp.innerHTML = "<span class=\"addr-chip addr-stack\">@8000</span>";
            regLr.innerHTML = "<span class=\"addr-chip addr-code\">-</span>";
            desc.innerText = "ptr이 가리키는 @7950을 읽었더니 42가 아니라 덮어써진 쓰레기값(9999)이 출력됩니다! 함수가 종료되면 사라지는 스택 메모리의 주소를 반환하면 안 되는 이유입니다.";
            usage.innerText = "USAGE: 1 FRAME (BUG REPRODUCED)";
            rack.innerHTML = `
                <div class="stack-frame-box" style="border-color: var(--accent-rose); background: color-mix(in srgb, var(--d-rose) 15%, transparent);">
                    <div class="frame-bar" style="color: var(--accent-rose);"><span>📦 FRAME: main() [*ptr 역참조 실행 결과]</span><span class="addr-chip addr-stack">FP: @8000 | SP: @8000</span></div>
                    <div class="frame-items-grid">
                        <div class="frame-mini-card"><span class="frame-mini-label">ptr</span><span>@7950 (Dangling)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">*ptr 값</span><span class="val-card" style="color:var(--accent-rose); font-weight:800;">9999 (쓰레기값 출력!)</span></div>
                        <div class="frame-mini-card"><span class="frame-mini-label">결과</span><span style="color:var(--accent-rose); font-weight:800;">메모리 오염 버그 확정</span></div>
                    </div>
                </div>
            `;
        }
    }

    const currentMax = SCENARIOS[simScenario].maxStep;
    document.getElementById('sim-prev-btn').disabled = (simStep === 0);

    // 마지막 단계 도달 시 '다음' 버튼을 루프(리셋) 버튼으로 활성화
    const nextBtn = document.getElementById('sim-next-btn');
    if (simStep === currentMax) {
        nextBtn.disabled = false;
        nextBtn.innerHTML = "🔄 처음부터 다시 (Step 0)";
        nextBtn.style.background = "#4f46e5";
        nextBtn.style.color = "#ffffff";
    } else {
        nextBtn.disabled = false;
        nextBtn.innerHTML = "▶ 다음 단계 (Next)";
        nextBtn.style.background = "#0284c7";
        nextBtn.style.color = "#ffffff";
    }
}

function simNext() {
    const currentMax = SCENARIOS[simScenario].maxStep;
    if (simStep < currentMax) {
        simStep++;
    } else {
        // 마지막 단계에서 다음 클릭 시 Step 0으로 자동 리셋/초기화
        simStep = 0;
    }
    simRender();
}

function simPrev() {
    if (simStep > 0) {
        simStep--;
        simRender();
    }
}

function simReset() {
    simStopAuto();
    simStep = 0;
    simRender();
}

function simToggleAuto() {
    if (simAutoTimer) {
        simStopAuto();
    } else {
        document.getElementById('sim-auto-btn').innerText = "⏸ 정지";
        simAutoTimer = setInterval(() => {
            const currentMax = SCENARIOS[simScenario].maxStep;
            if (simStep < currentMax) {
                simStep++;
                simRender();
            } else {
                simReset();
            }
        }, 2200);
    }
}

function simStopAuto() {
    if (simAutoTimer) {
        clearInterval(simAutoTimer);
        simAutoTimer = null;
        document.getElementById('sim-auto-btn').innerText = "▶▶ 자동";
    }
}

window.addEventListener('load', () => {
    updateSlide();
});
