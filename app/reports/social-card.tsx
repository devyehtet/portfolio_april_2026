import type { ReactElement } from "react";

const blue = "#092bc8";
const cream = "#fff7e9";
const red = "#ff1646";

export function renderReportSocialCard(): ReactElement {
  return (
    <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", overflow: "hidden", color: cream, fontFamily: "sans-serif", background: "linear-gradient(115deg, #f5ebdb 0%, #f8e8d6 20%, #fa4660 55%, #ff0037 100%)" }}>
      <div style={{ display: "flex", position: "absolute", left: -180, bottom: -300, width: 1120, height: 900, borderRadius: 600, background: "radial-gradient(ellipse, #032aff 0%, #1238ed 32%, rgba(49,40,230,0.66) 53%, rgba(49,40,230,0) 73%)" }} />
      <div style={{ display: "flex", position: "absolute", right: -180, bottom: -250, width: 750, height: 700, borderRadius: 400, background: "radial-gradient(ellipse, #fff5e4 0%, rgba(255,245,228,0.94) 30%, rgba(255,245,228,0) 71%)" }} />
      {Array.from({ length: 48 }, (_, index) => <div key={index} style={{ display: "flex", position: "absolute", left: index * 26, top: 0, width: 12, height: 630, background: index % 2 ? "rgba(255,255,255,0.024)" : "rgba(0,0,100,0.018)" }} />)}
      <div style={{ display: "flex", position: "absolute", left: 32, top: 28, width: 1136, height: 574, border: `2px solid ${cream}`, borderRadius: 38 }} />

      <div style={{ display: "flex", position: "absolute", left: 52, top: 48, width: 1096, height: 57, alignItems: "center", justifyContent: "space-between", padding: "0 20px 0 12px", borderRadius: 40, background: blue }}>
        <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
          <div style={{ display: "flex", width: 35, height: 35, alignItems: "center", justifyContent: "center", borderRadius: 30, background: cream }}>
            <svg width="19" height="20" viewBox="0 0 19 20"><path d="M3 16V4h8l5 5v7H3Z" fill="none" stroke={blue} strokeWidth="1.8" /><path d="M6 12h7M6 15h5M10 4v5h6" fill="none" stroke={blue} strokeWidth="1.5" /></svg>
          </div>
          <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: 1.4 }}>YE HTET AUNG</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 25 }}>
          <span style={{ fontSize: 12, letterSpacing: 2.2 }}>THE RESEARCH COLLECTION</span>
          <span style={{ display: "flex", border: `1px solid ${cream}`, background: red, borderRadius: 30, padding: "9px 17px", fontSize: 13, fontWeight: 700 }}>12 INDUSTRIES</span>
        </div>
      </div>

      <div style={{ display: "flex", position: "absolute", left: 76, top: 144, flexDirection: "column", width: 690 }}>
        <div style={{ display: "flex", gap: 9, marginBottom: 23 }}>
          {["RESEARCH", "BUSINESS", "OPPORTUNITY"].map((label) => <span key={label} style={{ display: "flex", border: `1px solid ${cream}`, borderRadius: 30, padding: "6px 13px", fontSize: 11, letterSpacing: 1.7, background: "rgba(16,29,140,0.13)" }}>{label}</span>)}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 77, fontWeight: 700, letterSpacing: -4.1, lineHeight: 1.03, textShadow: "0 2px 18px rgba(0,0,80,0.15)" }}>
          <span>Industry</span>
          <span>Report Library.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 21, fontSize: 24, lineHeight: 1.35, letterSpacing: -0.3 }}>
          <span>A broader view of the markets.</span>
          <span>A clearer next move.</span>
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 29 }}>
          <div style={{ display: "flex", flexDirection: "column", width: 130, height: 77, justifyContent: "space-between", borderRadius: 18, background: cream, color: blue, padding: "10px 15px" }}><span style={{ fontSize: 29, fontWeight: 700, letterSpacing: -1 }}>12</span><span style={{ fontSize: 11, fontWeight: 700 }}>Industry sectors</span></div>
          <div style={{ display: "flex", flexDirection: "column", width: 160, height: 77, justifyContent: "space-between", borderRadius: 18, background: cream, color: blue, padding: "10px 15px" }}><span style={{ fontSize: 29, fontWeight: 700, letterSpacing: -1 }}>One</span><span style={{ fontSize: 11, fontWeight: 700 }}>Report collection</span></div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 204, height: 77, borderRadius: 18, border: `1px solid ${cream}`, fontSize: 19, fontWeight: 700 }}>Explore the library ↗</div>
        </div>
      </div>

      <div style={{ display: "flex", position: "absolute", left: 826, top: 170, width: 237, height: 324, borderRadius: 20, background: blue, border: `2px solid ${cream}`, transform: "rotate(-13deg)", boxShadow: "0 20px 45px rgba(8,24,120,0.18)" }} />
      <div style={{ display: "flex", position: "absolute", left: 852, top: 181, width: 237, height: 324, borderRadius: 20, background: red, border: `2px solid ${cream}`, transform: "rotate(11deg)" }} />
      <div style={{ display: "flex", position: "absolute", left: 824, top: 168, width: 245, height: 332, flexDirection: "column", borderRadius: 20, background: cream, border: `2px solid ${blue}`, color: blue, padding: 23, transform: "rotate(2deg)", boxShadow: "0 18px 45px rgba(8,24,120,0.14)" }}>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>YE HTET AUNG / REPORTS</span>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 30, fontSize: 38, lineHeight: 1.05, fontWeight: 700, letterSpacing: -1.8 }}><span>Industry</span><span>insights.</span></div>
        <span style={{ display: "flex", marginTop: 17, padding: "6px 10px", borderRadius: 30, alignSelf: "flex-start", color: cream, background: red, fontSize: 9, fontWeight: 700, letterSpacing: 1 }}>THE RESEARCH COLLECTION</span>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 66, marginTop: 26, borderBottom: `1px solid ${blue}` }}>
          {[25, 47, 34, 58, 46, 65].map((height, index) => <div key={index} style={{ display: "flex", width: 24, height, borderRadius: "5px 5px 0 0", background: index === 4 ? red : blue, opacity: index === 0 ? 0.3 : 1 }} />)}
        </div>
        <span style={{ marginTop: 13, fontSize: 9, letterSpacing: 1.4 }}>12 SECTORS. ONE LIBRARY.</span>
      </div>

      <div style={{ display: "flex", position: "absolute", bottom: 48, left: 76, right: 76, alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ display: "flex", fontSize: 17, fontWeight: 700, letterSpacing: 0.2 }}>yehtet.com/reports</span>
        <span style={{ display: "flex", alignItems: "center", padding: "7px 15px", borderRadius: 30, background: blue, color: cream, fontSize: 11, fontWeight: 700, letterSpacing: 1.4 }}>YOUR NEXT INSIGHT STARTS HERE</span>
      </div>
    </div>
  );
}
