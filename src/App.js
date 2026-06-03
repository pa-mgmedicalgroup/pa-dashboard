import { useState, useEffect } from "react";

const today = new Date();
const fmt = (d) => d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

const STORAGE_KEY = "pa-dashboard-data";

const initialData = {
  appointments: [
    { id: 1, title: "ประชุม CEO + CFO", date: fmt(today), timeStart: "09:00", timeEnd: "10:30", location: "ห้องประชุม A", attendees: "CEO, CFO, ทีม Finance", status: "confirmed", note: "เตรียมสไลด์รายงาน Q2" },
    { id: 2, title: "นัด Vendor ใหม่", date: fmt(today), timeStart: "14:00", timeEnd: "15:00", location: "Zoom", attendees: "วิชัย, ตัวแทน Vendor", status: "pending", note: "ส่ง agenda ก่อน 1 วัน" },
    { id: 3, title: "ทานข้าวกลางวัน ผู้บริหาร", date: fmt(new Date(today.getTime() + 86400000)), timeStart: "12:00", timeEnd: "13:30", location: "ร้าน Siam", attendees: "CEO, Director", status: "confirmed", note: "" },
  ],
  tasks: [
    { id: 1, title: "จองตั๋วเครื่องบินไปสิงคโปร์", detail: "เที่ยวบิน 15 มิ.ย. กลับ 17 มิ.ย.", from: "CEO", due: "3 มิ.ย.", priority: "urgent", status: "todo" },
    { id: 2, title: "ส่งรายงาน Q2 ให้ Board", detail: "แนบสไลด์และ Excel", from: "ประชุม 1 มิ.ย.", due: "5 มิ.ย.", priority: "high", status: "inprogress" },
    { id: 3, title: "ต่ออายุสัญญาเช่าออฟฟิศ", detail: "ติดต่อนิติบุคคล", from: "CFO", due: "10 มิ.ย.", priority: "normal", status: "todo" },
    { id: 4, title: "เตรียมของขวัญวันเกิดลูกค้า VIP", detail: "ส่งถึงบ้านภายใน 7 มิ.ย.", from: "CEO", due: "7 มิ.ย.", priority: "high", status: "done" },
  ],
  meetings: [
    { id: 1, title: "ประชุมทีม Marketing", date: "1 มิ.ย. 2025", attendees: "สมชาย, มานี, วิชัย, ปราณี", decisions: "อนุมัติงบ 500,000 บาทแคมเปญ Q3", actions: [{ person: "มานี", task: "ทำ brief creative", due: "5 มิ.ย." }, { person: "วิชัย", task: "ส่งยอดขาย Q2", due: "3 มิ.ย." }], pending: "รอผล Legal ก่อนเซ็นสัญญา" },
    { id: 2, title: "ประชุม Board รายเดือน", date: "28 พ.ค. 2025", attendees: "CEO, CFO, COO, Board", decisions: "ขยายสาขาใหม่ 2 แห่ง", actions: [{ person: "CEO", task: "จัดทำ feasibility study", due: "15 มิ.ย." }], pending: "รอรายงาน market research" },
  ],
  documents: [
    { id: 1, name: "สัญญาเช่าออฟฟิศ 2025", category: "สัญญา", tag: ["สำคัญ", "ต่ออายุ"], status: "pending", date: "20 พ.ค. 2025" },
    { id: 2, name: "รายงาน Q2 Final", category: "รายงาน", tag: ["Board", "Finance"], status: "draft", date: "1 มิ.ย. 2025" },
    { id: 3, name: "Proposal Vendor ใหม่", category: "นำเสนอ", tag: ["Vendor"], status: "approved", date: "25 พ.ค. 2025" },
    { id: 4, name: "ใบเสร็จงานเลี้ยงสังสรรค์", category: "ใบเสร็จ", tag: ["Finance"], status: "approved", date: "15 พ.ค. 2025" },
  ],
};

const TABS = ["Dashboard", "นัดหมาย", "Tasks", "สรุปประชุม", "เอกสาร"];
const ICONS = ["⊞", "📅", "✅", "📝", "📁"];
const priorityColor = { urgent: "#ef4444", high: "#f97316", normal: "#6b7280" };
const priorityLabel = { urgent: "ด่วนมาก", high: "ด่วน", normal: "ปกติ" };
const statusColor = { confirmed: "#22c55e", pending: "#f59e0b", cancelled: "#ef4444" };
const statusLabel = { confirmed: "ยืนยันแล้ว", pending: "รอยืนยัน", cancelled: "ยกเลิก" };
const docStatus = { draft: { color: "#6b7280", label: "Draft" }, pending: { color: "#f59e0b", label: "รออนุมัติ" }, approved: { color: "#22c55e", label: "อนุมัติแล้ว" }, archive: { color: "#a3a3a3", label: "Archive" } };

const emptyAppt = { title: "", date: "", timeStart: "", timeEnd: "", location: "", attendees: "", status: "pending", note: "" };
const emptyTask = { title: "", detail: "", from: "", due: "", priority: "normal", status: "todo" };
const emptyDoc = { name: "", category: "รายงาน", tag: "", status: "draft" };
const emptyMeeting = { title: "", date: "", attendees: "", decisions: "", pending: "", actions: [] };

export default function PADashboard() {
  const [tab, setTab] = useState(0);
  const [data, setData] = useState(initialData);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  // Modals
  const [apptModal, setApptModal] = useState(null); // null | { mode: 'add'|'edit', item }
  const [taskModal, setTaskModal] = useState(null);
  const [meetingModal, setMeetingModal] = useState(null);
  const [docModal, setDocModal] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type, id }

  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [meetingActionInput, setMeetingActionInput] = useState({ person: "", task: "", due: "" });

  // Load from storage
  useEffect(() => {
    const load = async () => {
      try {
        const result = { value: localStorage.getItem(STORAGE_KEY) };
        if (result && result.value) {
          setData(JSON.parse(result.value));
        }
      } catch (e) {
        // No saved data yet, use initialData
      }
      setLoaded(true);
    };
    load();
  }, []);

  // Save to storage on data change
  useEffect(() => {
    if (!loaded) return;
    const save = async () => {
      setSaving(true);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {}
      setTimeout(() => setSaving(false), 800);
    };
    save();
  }, [data, loaded]);

  const updateData = (key, items) => setData(d => ({ ...d, [key]: items }));

  // Generic delete
  const deleteItem = (type, id) => {
    setData(d => ({ ...d, [type]: d[type].filter(x => x.id !== id) }));
    setConfirmDelete(null);
  };

  // Appointments
  const saveAppt = (item) => {
    if (!item.title) return;
    if (item.id) {
      updateData("appointments", data.appointments.map(a => a.id === item.id ? item : a));
    } else {
      updateData("appointments", [...data.appointments, { ...item, id: Date.now() }]);
    }
    setApptModal(null);
  };

  // Tasks
  const saveTask = (item) => {
    if (!item.title) return;
    if (item.id) {
      updateData("tasks", data.tasks.map(t => t.id === item.id ? item : t));
    } else {
      updateData("tasks", [...data.tasks, { ...item, id: Date.now() }]);
    }
    setTaskModal(null);
  };

  const cycleTaskStatus = (id) => {
    const cycle = { todo: "inprogress", inprogress: "done", done: "todo" };
    updateData("tasks", data.tasks.map(t => t.id === id ? { ...t, status: cycle[t.status] } : t));
  };

  // Meetings
  const saveMeeting = (item) => {
    if (!item.title) return;
    const withActions = { ...item, actions: item.actions || [] };
    if (item.id) {
      updateData("meetings", data.meetings.map(m => m.id === item.id ? withActions : m));
    } else {
      updateData("meetings", [...data.meetings, { ...withActions, id: Date.now() }]);
    }
    setMeetingModal(null);
  };

  // Documents
  const saveDoc = (item) => {
    if (!item.name) return;
    const tags = typeof item.tag === "string" ? item.tag.split(",").map(s => s.trim()).filter(Boolean) : item.tag;
    const final = { ...item, tag: tags, date: item.date || fmt(today) };
    if (item.id) {
      updateData("documents", data.documents.map(d => d.id === item.id ? final : d));
    } else {
      updateData("documents", [...data.documents, { ...final, id: Date.now() }]);
    }
    setDocModal(null);
  };

  const urgentTasks = data.tasks.filter(t => t.priority === "urgent" && t.status !== "done").length;
  const todayAppts = data.appointments.filter(a => a.date === fmt(today));
  const pendingDocs = data.documents.filter(d => d.status === "pending").length;

  // Styles
  const s = {
    wrap: { fontFamily: "'Sarabun', 'Noto Sans Thai', sans-serif", background: "#0f1117", minHeight: "100vh", color: "#e8e6f0" },
    header: { background: "linear-gradient(135deg, #1a1d2e 0%, #16192a 100%)", borderBottom: "1px solid #2a2d42", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" },
    logo: { fontSize: "17px", fontWeight: "700", color: "#c4b5fd", letterSpacing: "0.05em" },
    dateStr: { fontSize: "12px", color: "#6b6f8a" },
    nav: { display: "flex", gap: "4px", padding: "10px 24px", background: "#0f1117", borderBottom: "1px solid #1e2035" },
    navBtn: (a) => ({ background: a ? "#7c3aed" : "transparent", color: a ? "#fff" : "#6b6f8a", border: "none", borderRadius: "8px", padding: "7px 14px", cursor: "pointer", fontSize: "13px", fontWeight: a ? "600" : "400", transition: "all 0.15s", display: "flex", alignItems: "center", gap: "5px" }),
    body: { padding: "20px 24px", maxWidth: "1100px", margin: "0 auto" },
    grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" },
    grid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px", marginBottom: "20px" },
    card: { background: "#1a1d2e", borderRadius: "12px", border: "1px solid #2a2d42", padding: "20px" },
    cardTitle: { fontSize: "12px", color: "#6b6f8a", marginBottom: "12px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.08em" },
    stat: { fontSize: "30px", fontWeight: "700", color: "#c4b5fd" },
    statSub: { fontSize: "12px", color: "#6b6f8a", marginTop: "4px" },
    sh: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" },
    stitle: { fontSize: "15px", fontWeight: "700", color: "#e8e6f0" },
    btn: { background: "#7c3aed", color: "#fff", border: "none", borderRadius: "8px", padding: "7px 14px", cursor: "pointer", fontSize: "13px", fontWeight: "600" },
    btnDanger: { background: "#ef444422", color: "#ef4444", border: "1px solid #ef444444", borderRadius: "6px", padding: "4px 10px", cursor: "pointer", fontSize: "12px" },
    btnEdit: { background: "#7c3aed22", color: "#a78bfa", border: "1px solid #7c3aed44", borderRadius: "6px", padding: "4px 10px", cursor: "pointer", fontSize: "12px" },
    btnGhost: { background: "transparent", color: "#7c3aed", border: "1px solid #7c3aed", borderRadius: "6px", padding: "5px 10px", cursor: "pointer", fontSize: "12px" },
    row: { background: "#14172a", borderRadius: "10px", padding: "14px 16px", marginBottom: "10px", border: "1px solid #1e2035", display: "flex", alignItems: "flex-start", gap: "12px" },
    badge: (c) => ({ background: c + "22", color: c, borderRadius: "6px", padding: "2px 8px", fontSize: "11px", fontWeight: "600", display: "inline-block" }),
    tag: { background: "#2a2d42", color: "#a89fcc", borderRadius: "20px", padding: "2px 10px", fontSize: "11px", display: "inline-block", marginRight: "4px", marginTop: "4px" },
    input: { background: "#14172a", border: "1px solid #2a2d42", borderRadius: "8px", padding: "8px 12px", color: "#e8e6f0", fontSize: "13px", width: "100%", boxSizing: "border-box", outline: "none" },
    select: { background: "#14172a", border: "1px solid #2a2d42", borderRadius: "8px", padding: "8px 12px", color: "#e8e6f0", fontSize: "13px", width: "100%", boxSizing: "border-box" },
    modal: { position: "fixed", inset: 0, background: "#000000aa", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
    modalBox: { background: "#1a1d2e", borderRadius: "14px", border: "1px solid #2a2d42", padding: "24px", width: "500px", maxWidth: "95vw", maxHeight: "90vh", overflowY: "auto" },
    label: { fontSize: "12px", color: "#6b6f8a", marginBottom: "5px", display: "block" },
    fr: { marginBottom: "13px" },
    dot: (c) => ({ width: "8px", height: "8px", borderRadius: "50%", background: c, display: "inline-block", marginRight: "6px" }),
    taskCheck: (st) => ({ width: "20px", height: "20px", borderRadius: "50%", border: `2px solid ${st === "done" ? "#22c55e" : st === "inprogress" ? "#f59e0b" : "#3a3d55"}`, background: st === "done" ? "#22c55e22" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px" }),
    divider: { borderTop: "1px solid #1e2035", margin: "14px 0" },
    actionRow: { display: "flex", gap: "8px", alignItems: "center" },
  };

  // Reusable form field
  const Field = ({ label, value, onChange, type = "text", children }) => (
    <div style={s.fr}>
      <label style={s.label}>{label}</label>
      {children || <input type={type} style={s.input} value={value} onChange={e => onChange(e.target.value)} />}
    </div>
  );

  // Edit/Delete action buttons
  const ActionBtns = ({ onEdit, onDelete }) => (
    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
      <button style={s.btnEdit} onClick={onEdit}>✏️ แก้ไข</button>
      <button style={s.btnDanger} onClick={onDelete}>🗑️</button>
    </div>
  );

  // Generic modal wrapper
  const Modal = ({ title, onClose, onSave, children }) => (
    <div style={s.modal}>
      <div style={s.modalBox}>
        <div style={{ fontSize: "15px", fontWeight: "700", marginBottom: "18px", color: "#c4b5fd" }}>{title}</div>
        {children}
        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "16px" }}>
          <button style={s.btnGhost} onClick={onClose}>ยกเลิก</button>
          <button style={s.btn} onClick={onSave}>บันทึก</button>
        </div>
      </div>
    </div>
  );

  // Appointment Form
  const ApptForm = ({ item, setItem }) => (
    <>
      {[["ชื่อนัดหมาย", "title"], ["วันที่", "date"], ["เวลาเริ่ม", "timeStart"], ["เวลาสิ้นสุด", "timeEnd"], ["สถานที่", "location"], ["ผู้เข้าร่วม", "attendees"], ["หมายเหตุ", "note"]].map(([label, key]) => (
        <Field key={key} label={label} value={item[key] || ""} onChange={v => setItem(p => ({ ...p, [key]: v }))} />
      ))}
      <div style={s.fr}>
        <label style={s.label}>Status</label>
        <select style={s.select} value={item.status} onChange={e => setItem(p => ({ ...p, status: e.target.value }))}>
          <option value="pending">รอยืนยัน</option>
          <option value="confirmed">ยืนยันแล้ว</option>
          <option value="cancelled">ยกเลิก</option>
        </select>
      </div>
    </>
  );

  // Task Form
  const TaskForm = ({ item, setItem }) => (
    <>
      {[["ชื่องาน", "title"], ["รายละเอียด", "detail"], ["ผู้สั่ง / ที่มา", "from"], ["วันครบกำหนด", "due"]].map(([label, key]) => (
        <Field key={key} label={label} value={item[key] || ""} onChange={v => setItem(p => ({ ...p, [key]: v }))} />
      ))}
      <div style={s.fr}>
        <label style={s.label}>Priority</label>
        <select style={s.select} value={item.priority} onChange={e => setItem(p => ({ ...p, priority: e.target.value }))}>
          <option value="urgent">ด่วนมาก</option>
          <option value="high">ด่วน</option>
          <option value="normal">ปกติ</option>
        </select>
      </div>
      <div style={s.fr}>
        <label style={s.label}>Status</label>
        <select style={s.select} value={item.status} onChange={e => setItem(p => ({ ...p, status: e.target.value }))}>
          <option value="todo">To-do</option>
          <option value="inprogress">กำลังทำ</option>
          <option value="done">เสร็จแล้ว</option>
        </select>
      </div>
    </>
  );

  // Meeting Form
  const MeetingForm = ({ item, setItem }) => {
    const [actionRow, setActionRow] = useState({ person: "", task: "", due: "" });
    return (
      <>
        {[["ชื่อประชุม", "title"], ["วันที่", "date"], ["ผู้เข้าร่วม", "attendees"], ["การตัดสินใจ", "decisions"], ["ประเด็นค้างอยู่", "pending"]].map(([label, key]) => (
          <Field key={key} label={label} value={item[key] || ""} onChange={v => setItem(p => ({ ...p, [key]: v }))} />
        ))}
        <div style={s.fr}>
          <label style={s.label}>Action Items</label>
          {(item.actions || []).map((a, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", background: "#0f1117", borderRadius: "6px", padding: "7px 10px", marginBottom: "6px" }}>
              <span style={{ flex: 1, fontSize: "12px", color: "#a89fcc" }}>{a.person} — {a.task} (ครบ {a.due})</span>
              <button style={s.btnDanger} onClick={() => setItem(p => ({ ...p, actions: p.actions.filter((_, j) => j !== i) }))}>✕</button>
            </div>
          ))}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr", gap: "6px", marginTop: "6px" }}>
            <input style={s.input} placeholder="ชื่อ" value={actionRow.person} onChange={e => setActionRow(p => ({ ...p, person: e.target.value }))} />
            <input style={s.input} placeholder="งาน" value={actionRow.task} onChange={e => setActionRow(p => ({ ...p, task: e.target.value }))} />
            <input style={s.input} placeholder="ครบ" value={actionRow.due} onChange={e => setActionRow(p => ({ ...p, due: e.target.value }))} />
          </div>
          <button style={{ ...s.btnGhost, marginTop: "8px", fontSize: "12px" }} onClick={() => {
            if (!actionRow.person || !actionRow.task) return;
            setItem(p => ({ ...p, actions: [...(p.actions || []), { ...actionRow }] }));
            setActionRow({ person: "", task: "", due: "" });
          }}>+ เพิ่ม Action Item</button>
        </div>
      </>
    );
  };

  // Doc Form
  const DocForm = ({ item, setItem }) => (
    <>
      <Field label="ชื่อเอกสาร" value={item.name || ""} onChange={v => setItem(p => ({ ...p, name: v }))} />
      <div style={s.fr}>
        <label style={s.label}>หมวดหมู่</label>
        <select style={s.select} value={item.category} onChange={e => setItem(p => ({ ...p, category: e.target.value }))}>
          {["สัญญา", "รายงาน", "นำเสนอ", "ใบเสร็จ", "อื่นๆ"].map(c => <option key={c}>{c}</option>)}
        </select>
      </div>
      <Field label="Tag (คั่นด้วย ,)" value={typeof item.tag === "string" ? item.tag : (item.tag || []).join(", ")} onChange={v => setItem(p => ({ ...p, tag: v }))} />
      <div style={s.fr}>
        <label style={s.label}>Status</label>
        <select style={s.select} value={item.status} onChange={e => setItem(p => ({ ...p, status: e.target.value }))}>
          <option value="draft">Draft</option>
          <option value="pending">รออนุมัติ</option>
          <option value="approved">อนุมัติแล้ว</option>
          <option value="archive">Archive</option>
        </select>
      </div>
    </>
  );

  // Confirm delete modal
  const ConfirmDeleteModal = () => confirmDelete ? (
    <div style={s.modal}>
      <div style={{ ...s.modalBox, width: "360px" }}>
        <div style={{ fontSize: "15px", fontWeight: "700", marginBottom: "12px", color: "#ef4444" }}>🗑️ ยืนยันการลบ</div>
        <div style={{ fontSize: "13px", color: "#a89fcc", marginBottom: "20px" }}>ต้องการลบรายการนี้ใช่หรือไม่? ไม่สามารถกู้คืนได้</div>
        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
          <button style={s.btnGhost} onClick={() => setConfirmDelete(null)}>ยกเลิก</button>
          <button style={{ ...s.btn, background: "#ef4444" }} onClick={() => deleteItem(confirmDelete.type, confirmDelete.id)}>ลบ</button>
        </div>
      </div>
    </div>
  ) : null;

  // Stateful modal components
  const ApptModal = () => {
    const [item, setItem] = useState(apptModal?.item || emptyAppt);
    return (
      <Modal title={apptModal?.mode === "edit" ? "แก้ไขนัดหมาย" : "เพิ่มนัดหมายใหม่"} onClose={() => setApptModal(null)} onSave={() => saveAppt(item)}>
        <ApptForm item={item} setItem={setItem} />
      </Modal>
    );
  };

  const TaskModal = () => {
    const [item, setItem] = useState(taskModal?.item || emptyTask);
    return (
      <Modal title={taskModal?.mode === "edit" ? "แก้ไข Task" : "เพิ่ม Task ใหม่"} onClose={() => setTaskModal(null)} onSave={() => saveTask(item)}>
        <TaskForm item={item} setItem={setItem} />
      </Modal>
    );
  };

  const MeetingModal = () => {
    const [item, setItem] = useState(meetingModal?.item || emptyMeeting);
    return (
      <Modal title={meetingModal?.mode === "edit" ? "แก้ไขสรุปประชุม" : "เพิ่มสรุปประชุม"} onClose={() => setMeetingModal(null)} onSave={() => saveMeeting(item)}>
        <MeetingForm item={item} setItem={setItem} />
      </Modal>
    );
  };

  const DocModal = () => {
    const [item, setItem] = useState(docModal?.item || emptyDoc);
    return (
      <Modal title={docModal?.mode === "edit" ? "แก้ไขเอกสาร" : "เพิ่มเอกสารใหม่"} onClose={() => setDocModal(null)} onSave={() => saveDoc(item)}>
        <DocForm item={item} setItem={setItem} />
      </Modal>
    );
  };

  // RENDER SECTIONS
  const renderDashboard = () => (
    <div>
      <div style={s.grid3}>
        <div style={{ ...s.card, borderLeft: "3px solid #7c3aed" }}>
          <div style={s.cardTitle}>นัดหมายวันนี้</div>
          <div style={s.stat}>{todayAppts.length}</div>
          <div style={s.statSub}>รายการ</div>
        </div>
        <div style={{ ...s.card, borderLeft: "3px solid #ef4444" }}>
          <div style={s.cardTitle}>Task ด่วนมาก</div>
          <div style={{ ...s.stat, color: urgentTasks > 0 ? "#ef4444" : "#22c55e" }}>{urgentTasks}</div>
          <div style={s.statSub}>รายการที่รอดำเนินการ</div>
        </div>
        <div style={{ ...s.card, borderLeft: "3px solid #f59e0b" }}>
          <div style={s.cardTitle}>เอกสารรออนุมัติ</div>
          <div style={{ ...s.stat, color: "#f59e0b" }}>{pendingDocs}</div>
          <div style={s.statSub}>รายการ</div>
        </div>
      </div>
      <div style={s.grid2}>
        <div style={s.card}>
          <div style={s.cardTitle}>📅 นัดหมายวันนี้</div>
          {todayAppts.length === 0 && <div style={{ color: "#6b6f8a", fontSize: "13px" }}>ไม่มีนัดหมายวันนี้</div>}
          {todayAppts.map(a => (
            <div key={a.id} style={{ ...s.row, marginBottom: "8px" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "14px", fontWeight: "600", marginBottom: "4px" }}>{a.title}</div>
                <div style={{ fontSize: "12px", color: "#6b6f8a" }}>{a.timeStart} – {a.timeEnd} · {a.location}</div>
              </div>
              <span style={s.badge(statusColor[a.status])}>{statusLabel[a.status]}</span>
            </div>
          ))}
        </div>
        <div style={s.card}>
          <div style={s.cardTitle}>✅ Tasks ที่ต้องทำ</div>
          {data.tasks.filter(t => t.status !== "done").slice(0, 4).map(t => (
            <div key={t.id} style={{ ...s.row, marginBottom: "8px" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "14px", fontWeight: "600", marginBottom: "2px" }}>{t.title}</div>
                <div style={{ fontSize: "12px", color: "#6b6f8a" }}>ครบ {t.due} · {t.from}</div>
              </div>
              <span style={s.badge(priorityColor[t.priority])}>{priorityLabel[t.priority]}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ ...s.card, marginTop: "16px" }}>
        <div style={s.cardTitle}>📝 Action Items จากประชุมล่าสุด</div>
        {data.meetings[0]?.actions.map((a, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderBottom: "1px solid #1e2035" }}>
            <div style={{ width: "16px", height: "16px", borderRadius: "4px", border: "2px solid #3a3d55", flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <span style={{ fontWeight: "600", fontSize: "13px" }}>{a.person}</span>
              <span style={{ color: "#6b6f8a", fontSize: "13px" }}> — {a.task}</span>
            </div>
            <span style={{ fontSize: "12px", color: "#f59e0b" }}>ครบ {a.due}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAppointments = () => (
    <div>
      <div style={s.sh}>
        <div style={s.stitle}>นัดหมายทั้งหมด ({data.appointments.length})</div>
        <button style={s.btn} onClick={() => setApptModal({ mode: "add", item: { ...emptyAppt } })}>+ เพิ่มนัดหมาย</button>
      </div>
      {data.appointments.map(a => (
        <div key={a.id} style={s.row}>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "14px", fontWeight: "700" }}>{a.title}</span>
              <span style={s.badge(statusColor[a.status])}>{statusLabel[a.status]}</span>
            </div>
            <div style={{ fontSize: "13px", color: "#a89fcc", marginBottom: "3px" }}>📅 {a.date} · {a.timeStart} – {a.timeEnd}</div>
            <div style={{ fontSize: "12px", color: "#6b6f8a" }}>📍 {a.location} · 👥 {a.attendees}</div>
            {a.note && <div style={{ fontSize: "12px", color: "#7c3aed", marginTop: "5px" }}>💬 {a.note}</div>}
          </div>
          <ActionBtns
            onEdit={() => setApptModal({ mode: "edit", item: { ...a } })}
            onDelete={() => setConfirmDelete({ type: "appointments", id: a.id })}
          />
        </div>
      ))}
      {apptModal && <ApptModal />}
    </div>
  );

  const renderTasks = () => {
    const cols = ["todo", "inprogress", "done"];
    const colLabel = { todo: "To-do", inprogress: "กำลังทำ", done: "เสร็จแล้ว" };
    const colColor = { todo: "#6b7280", inprogress: "#f59e0b", done: "#22c55e" };
    return (
      <div>
        <div style={s.sh}>
          <div style={s.stitle}>Task ทั้งหมด ({data.tasks.length})</div>
          <button style={s.btn} onClick={() => setTaskModal({ mode: "add", item: { ...emptyTask } })}>+ เพิ่ม Task</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
          {cols.map(col => (
            <div key={col} style={{ ...s.card, padding: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                <span style={s.dot(colColor[col])} />
                <span style={{ fontSize: "13px", fontWeight: "700", color: colColor[col] }}>{colLabel[col]}</span>
                <span style={{ marginLeft: "auto", background: "#2a2d42", borderRadius: "20px", padding: "1px 8px", fontSize: "11px", color: "#6b6f8a" }}>
                  {data.tasks.filter(t => t.status === col).length}
                </span>
              </div>
              {data.tasks.filter(t => t.status === col).map(t => (
                <div key={t.id} style={{ background: "#0f1117", borderRadius: "8px", padding: "10px 12px", marginBottom: "8px", border: "1px solid #1e2035" }}>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "6px", alignItems: "flex-start" }}>
                    <div style={s.taskCheck(t.status)} onClick={() => cycleTaskStatus(t.id)}>
                      {t.status === "done" && <span style={{ fontSize: "10px", color: "#22c55e" }}>✓</span>}
                      {t.status === "inprogress" && <span style={{ fontSize: "9px", color: "#f59e0b" }}>●</span>}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "13px", fontWeight: "600", textDecoration: t.status === "done" ? "line-through" : "none", color: t.status === "done" ? "#6b6f8a" : "#e8e6f0" }}>{t.title}</div>
                      {t.detail && <div style={{ fontSize: "11px", color: "#6b6f8a", marginTop: "3px" }}>{t.detail}</div>}
                    </div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={s.badge(priorityColor[t.priority])}>{priorityLabel[t.priority]}</span>
                    <span style={{ fontSize: "11px", color: "#6b6f8a" }}>ครบ {t.due}</span>
                  </div>
                  <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
                    <button style={{ ...s.btnEdit, fontSize: "11px", padding: "3px 8px" }} onClick={() => setTaskModal({ mode: "edit", item: { ...t } })}>✏️ แก้ไข</button>
                    <button style={{ ...s.btnDanger, fontSize: "11px", padding: "3px 8px" }} onClick={() => setConfirmDelete({ type: "tasks", id: t.id })}>🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        {taskModal && <TaskModal />}
      </div>
    );
  };

  const renderMeetings = () => (
    <div>
      <div style={s.sh}>
        <div style={s.stitle}>สรุปประชุมทั้งหมด ({data.meetings.length})</div>
        <button style={s.btn} onClick={() => setMeetingModal({ mode: "add", item: { ...emptyMeeting } })}>+ เพิ่มสรุปประชุม</button>
      </div>
      {data.meetings.map(m => (
        <div key={m.id} style={{ ...s.card, marginBottom: "14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div style={{ cursor: "pointer", flex: 1 }} onClick={() => setSelectedMeeting(selectedMeeting?.id === m.id ? null : m)}>
              <div style={{ fontSize: "14px", fontWeight: "700", marginBottom: "4px" }}>{m.title}</div>
              <div style={{ fontSize: "12px", color: "#6b6f8a" }}>📅 {m.date} · 👥 {m.attendees}</div>
            </div>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <button style={s.btnEdit} onClick={() => setMeetingModal({ mode: "edit", item: { ...m, actions: m.actions || [] } })}>✏️ แก้ไข</button>
              <button style={s.btnDanger} onClick={() => setConfirmDelete({ type: "meetings", id: m.id })}>🗑️</button>
              <span style={{ color: "#7c3aed", fontSize: "16px", cursor: "pointer" }} onClick={() => setSelectedMeeting(selectedMeeting?.id === m.id ? null : m)}>{selectedMeeting?.id === m.id ? "▲" : "▼"}</span>
            </div>
          </div>
          {selectedMeeting?.id === m.id && (
            <div style={{ marginTop: "14px" }}>
              <div style={s.divider} />
              <div style={{ marginBottom: "12px" }}>
                <div style={{ fontSize: "12px", color: "#7c3aed", fontWeight: "700", marginBottom: "5px" }}>การตัดสินใจ</div>
                <div style={{ fontSize: "13px" }}>{m.decisions}</div>
              </div>
              <div style={{ marginBottom: "12px" }}>
                <div style={{ fontSize: "12px", color: "#7c3aed", fontWeight: "700", marginBottom: "8px" }}>Action Items</div>
                {(m.actions || []).map((a, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "7px 0", borderBottom: "1px solid #1e2035" }}>
                    <div style={{ width: "14px", height: "14px", borderRadius: "4px", border: "2px solid #3a3d55", flexShrink: 0 }} />
                    <span style={{ fontWeight: "600", fontSize: "13px", minWidth: "80px" }}>{a.person}</span>
                    <span style={{ color: "#a89fcc", fontSize: "13px", flex: 1 }}>{a.task}</span>
                    <span style={{ fontSize: "12px", color: "#f59e0b" }}>ครบ {a.due}</span>
                  </div>
                ))}
              </div>
              {m.pending && (
                <div>
                  <div style={{ fontSize: "12px", color: "#f59e0b", fontWeight: "700", marginBottom: "5px" }}>⏳ ประเด็นค้างอยู่</div>
                  <div style={{ fontSize: "13px", color: "#a89fcc" }}>{m.pending}</div>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
      {meetingModal && <MeetingModal />}
    </div>
  );

  const renderDocuments = () => (
    <div>
      <div style={s.sh}>
        <div style={s.stitle}>เอกสารทั้งหมด ({data.documents.length})</div>
        <button style={s.btn} onClick={() => setDocModal({ mode: "add", item: { ...emptyDoc } })}>+ เพิ่มเอกสาร</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        {data.documents.map(d => (
          <div key={d.id} style={s.card}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", alignItems: "flex-start" }}>
              <span style={{ fontSize: "13px", fontWeight: "700", flex: 1, marginRight: "8px" }}>{d.name}</span>
              <span style={s.badge(docStatus[d.status].color)}>{docStatus[d.status].label}</span>
            </div>
            <div style={{ fontSize: "12px", color: "#6b6f8a", marginBottom: "8px" }}>📂 {d.category} · 📅 {d.date}</div>
            <div style={{ marginBottom: "10px" }}>{(d.tag || []).map(t => <span key={t} style={s.tag}>{t}</span>)}</div>
            <div style={{ display: "flex", gap: "6px" }}>
              <button style={s.btnEdit} onClick={() => setDocModal({ mode: "edit", item: { ...d, tag: (d.tag || []).join(", ") } })}>✏️ แก้ไข</button>
              <button style={s.btnDanger} onClick={() => setConfirmDelete({ type: "documents", id: d.id })}>🗑️</button>
            </div>
          </div>
        ))}
      </div>
      {docModal && <DocModal />}
    </div>
  );

  const renders = [renderDashboard, renderAppointments, renderTasks, renderMeetings, renderDocuments];

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div>
          <div style={s.logo}>PA Dashboard</div>
          <div style={s.dateStr}>{fmt(today)}</div>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {saving && <div style={{ fontSize: "11px", color: "#6b6f8a" }}>💾 กำลังบันทึก...</div>}
          {!saving && loaded && <div style={{ fontSize: "11px", color: "#22c55e" }}>✓ บันทึกแล้ว</div>}
          <div style={{ background: "#1e2035", borderRadius: "8px", padding: "6px 12px", fontSize: "12px", color: "#a89fcc" }}>
            🔔 {urgentTasks} งานด่วน
          </div>
        </div>
      </div>
      <div style={s.nav}>
        {TABS.map((t, i) => (
          <button key={t} style={s.navBtn(tab === i)} onClick={() => setTab(i)}>
            <span>{ICONS[i]}</span> {t}
          </button>
        ))}
      </div>
      <div style={s.body}>
        {renders[tab]()}
      </div>
      <ConfirmDeleteModal />
    </div>
  );
}
