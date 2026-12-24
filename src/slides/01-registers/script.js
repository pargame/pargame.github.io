const simSteps = [
    {
        line: "line-main",
        pc: "@1000",
        lr: "대기 (@0)",
        w0: "0",
        w1: "0",
        fromId: "line-main",
        toId: "regbox-pc",
        packetText: "Entry",
        packetTone: "var(--d-blue)",
        markTarget: "regbox-pc",
        markClass: "mark-blue",
        desc: "진입점(Step 0): 프로그램 진입점 _main 머리에 도달했습니다. PC는 첫 번째 기계어 번지(@1000)를 가리킵니다."
    },
    {
        line: "line-0",
        pc: "@1004",
        lr: "대기 (@0)",
        w0: "5",
        w1: "0",
        fromId: "line-0",
        toId: "regbox-w0",
        packetText: "5",
        packetTone: "var(--d-green)",
        markTarget: "regbox-w0",
        markClass: "mark-green",
        desc: "1단계: mov w0, #5 실행! 상수 5가 W0 레지스터에 기록되고, PC는 다음 명령어 번지(@1004)로 4바이트 전진합니다."
    },
    {
        line: "line-1",
        pc: "@1008",
        lr: "대기 (@0)",
        w0: "5",
        w1: "7",
        fromId: "line-1",
        toId: "regbox-w1",
        packetText: "7",
        packetTone: "var(--d-amber)",
        markTarget: "regbox-w1",
        markClass: "mark-amber",
        desc: "2단계: mov w1, #7 실행! 두 번째 인자 7이 W1 레지스터에 기록되고, PC는 @1008로 전진합니다."
    },
    {
        line: "line-2",
        pc: "@2000",
        lr: "@1012",
        w0: "5",
        w1: "7",
        fromId: "line-2",
        toId: "regbox-lr",
        packetText: "LR ← @1012",
        packetTone: "var(--d-blue)",
        markTarget: "regbox-lr",
        markClass: "mark-blue",
        desc: "3단계: bl _add_numbers 함수 호출! 복귀 주소(@1012)가 LR(X30)에 보관되고, PC는 함수 시작 번지(@2000)로 점프합니다."
    },
    {
        line: "line-6",
        pc: "@2004",
        lr: "@1012",
        w0: "12",
        w1: "7",
        fromId: "line-6",
        toId: "regbox-w0",
        packetText: "12 (5+7)",
        packetTone: "var(--d-green)",
        markTarget: "regbox-w0",
        markClass: "mark-green",
        desc: "4단계: add w0, w0, w1 ALU 덧셈! W0(5) + W1(7) = 12 결과가 반환값 레지스터 W0에 저장됩니다."
    },
    {
        line: "line-7",
        pc: "@1012",
        lr: "@1012",
        w0: "12",
        w1: "7",
        fromId: "regbox-lr",
        toId: "regbox-pc",
        packetText: "PC ← @1012",
        packetTone: "var(--d-rose)",
        markTarget: "regbox-pc",
        markClass: "mark-rose",
        desc: "5단계: ret 함수 복귀! LR에 저장되어 있던 복귀 주소 @1012를 PC에 다시 장착하여 호출자로 안전하게 복귀합니다."
    },
    {
        line: "line-3",
        pc: "@1016",
        lr: "@1012",
        w0: "12",
        w1: "7",
        fromId: "regbox-w0",
        toId: "stack-slot-sp8",
        packetText: "12 (결과)",
        packetTone: "var(--d-purple)",
        markTarget: "stack-slot-sp8",
        markClass: "mark-purple",
        desc: "6단계: str w0, [sp, #8] 스택 저장! 반환값 12가 스택 프레임 @8008 번지에 영구 저장되었습니다! 전체 사이클 완료."
    }
];

function clearSimMarks() {
    ['regbox-pc', 'regbox-lr', 'regbox-w0', 'regbox-w1', 'regbox-sp', 'stack-slot-sp8', 'stack-slot-sp0'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.remove('mark-blue', 'mark-green', 'mark-amber', 'mark-purple', 'mark-rose');
        }
    });
}

function simRender(triggerPacket = false) {
    clearSimMarks();
    document.querySelectorAll('.code-line').forEach(l => l.classList.remove('current'));

    const slotSp8 = document.getElementById('slot-sp8-val');

    const s = simSteps[simStep];
    const targetLine = document.getElementById(s.line);
    if (targetLine) targetLine.classList.add('current');

    document.getElementById('sim-pc').innerText = s.pc;
    document.getElementById('sim-lr').innerText = s.lr;
    document.getElementById('sim-w0').innerText = s.w0;
    document.getElementById('sim-w1').innerText = s.w1;
    document.getElementById('sim-desc').innerText = s.desc;

    // Stack slot update (idx 6: str w0, [sp, #8])
    if (simStep === simSteps.length - 1) {
        if (slotSp8) {
            slotSp8.innerText = "12 (값 저장됨)";
            slotSp8.className = "addr-chip tone-green";
        }
    } else {
        if (slotSp8) {
            slotSp8.innerText = "(비어있음 @8008)";
            slotSp8.className = "addr-chip";
        }
    }

    if (triggerPacket && s.fromId && s.toId) {
        launchPacket(s.fromId, s.toId, s.packetText, s.packetTone, () => {
            const markEl = document.getElementById(s.markTarget);
            if (markEl) markEl.classList.add(s.markClass);
        });
    } else {
        const markEl = document.getElementById(s.markTarget);
        if (markEl) markEl.classList.add(s.markClass);
    }
}

defineSim({ last: () => simSteps.length - 1, render: simRender, delay: 1400 });
