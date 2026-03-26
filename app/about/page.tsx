import Link from "next/link";

export default function AboutPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0a0a0f",
        color: "#fff",
        fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
      }}
    >
      {/* Navigation */}
      <nav
        style={{
          padding: "20px 32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <Link
          href="/"
          style={{
            fontSize: 20,
            fontWeight: 700,
            color: "#fff",
            textDecoration: "none",
          }}
        >
          OHZI<span style={{ color: "#00ff88" }}>.</span>
        </Link>
        <Link
          href="/"
          style={{
            fontSize: 14,
            color: "#888899",
            textDecoration: "none",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          Back to Home
        </Link>
      </nav>

      {/* Content */}
      <main
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "80px 24px",
        }}
      >
        <div
          style={{
            width: 40,
            height: 3,
            background: "#00ff88",
            borderRadius: 2,
            marginBottom: 24,
          }}
        />

        <h1
          style={{
            fontSize: "clamp(32px, 5vw, 56px)",
            fontWeight: 700,
            lineHeight: 1.1,
            marginBottom: 32,
          }}
        >
          About Us
        </h1>

        <p
          style={{
            fontSize: 18,
            lineHeight: 1.8,
            color: "#888899",
            marginBottom: 24,
          }}
        >
          We are a creative studio specializing in immersive 3D web experiences.
          Our team combines cutting-edge WebGL technology with thoughtful design
          to create digital experiences that captivate and inspire.
        </p>

        <p
          style={{
            fontSize: 18,
            lineHeight: 1.8,
            color: "#888899",
            marginBottom: 24,
          }}
        >
          From interactive product showcases to full-scale virtual environments,
          we push the boundaries of what&apos;s possible in the browser. Every
          project is crafted with performance in mind — because beautiful
          experiences should also be smooth ones.
        </p>

        <p
          style={{
            fontSize: 18,
            lineHeight: 1.8,
            color: "#888899",
            marginBottom: 48,
          }}
        >
          This demo showcases our capabilities: procedural 3D environments,
          scroll-driven camera movement, interactive hotspots, particle systems,
          and cinematic post-processing — all running in real-time in your
          browser.
        </p>

        <Link
          href="/"
          style={{
            display: "inline-block",
            padding: "14px 36px",
            border: "1px solid #00ff88",
            borderRadius: 50,
            color: "#00ff88",
            fontSize: 16,
            fontWeight: 500,
            textDecoration: "none",
            letterSpacing: "0.05em",
            transition: "all 0.3s",
          }}
        >
          Explore the Experience →
        </Link>
      </main>
    </div>
  );
}
