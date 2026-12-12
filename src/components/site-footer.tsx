import {
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  FileCheck2,
  FileText,
  LockKeyhole,
  Search,
} from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer" id="visa-resources">
      <div className="footer-grid">
        <div className="footer-about">
          <div className="footer-brand">
            <span>
              <FileCheck2 size={22} />
            </span>
            <strong>Visa Undertaking Form</strong>
          </div>
          <p>
            A private workspace for preparing, reviewing and printing your
            undertaking document.
          </p>
          <span className="footer-private">
            <LockKeyhole size={13} /> Your details stay in your browser
          </span>
        </div>
        <nav className="footer-links" aria-label="Indian visa resources">
          <h2>Indian visa resources</h2>
          <a
            href="https://indianvisa-bangladesh.nic.in/visa/index.html"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FileText size={15} />
            <span>
              Visa application<small>indianvisa-bangladesh.nic.in</small>
            </span>
            <ArrowUpRight size={15} />
          </a>
          <a
            href="https://appointment.ivacbd.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <CalendarDays size={15} />
            <span>
              IVAC appointment<small>appointment.ivacbd.com</small>
            </span>
            <ArrowUpRight size={15} />
          </a>
          <a
            href="https://indianvisa-bangladesh.nic.in/visa/StatusEnquiry"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Search size={15} />
            <span>
              Application status<small>Check your visa application</small>
            </span>
            <ArrowUpRight size={15} />
          </a>
        </nav>
        <div className="footer-document">
          <h2>Original document</h2>
          <div className="original-file">
            <FileText size={24} />
            <div>
              <strong>Visa Undertaking Form</strong>
              <span>Blank original · PDF · 1 page</span>
            </div>
          </div>
          <a
            className="original-download"
            href="/templates/visa-undertaking-form.pdf"
            download="Visa_Undertaking_Form_Original.pdf"
          >
            <ArrowDownToLine size={15} /> Download original PDF
          </a>
          <p>
            Prefer to fill it by hand? Download and print the unchanged
            original.
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        <p>
          This is an independent document preparation utility and is not
          affiliated with any government authority.
        </p>
        <span>
          Designed and developed by{" "}
          <a
            href="https://sudiptaroy.dev/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Sudipta Roy <span></span>
            <ArrowUpRight size={12} />
          </a>
        </span>
      </div>
    </footer>
  );
}
