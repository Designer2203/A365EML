import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  EMPTY_DETAILS,
  buildSignatureDocument,
  buildSignatureHtml,
  buildSignaturePlainText,
  isValidEmail,
  signatureFileName
} from './signature/buildSignature.js';
import { copyPlainText, copyRichHtml, downloadTextFile } from './signature/clipboard.js';
import {
  APP_LOGO,
  BRAND,
  SOCIAL_LINKS,
  getSignatureLogoUrl,
  isLocalEnvironment
} from './signature/assets.js';

const STORAGE_KEY = 'aladdin365-signature-details-v1';
const SIGNATURE_WIDTH = 600;

const FIELDS = [
  { id: 'name', label: 'Full name', placeholder: 'e.g. Priya Sharma', autoComplete: 'name', required: true },
  { id: 'designation', label: 'Designation', placeholder: 'e.g. Business Development Manager', autoComplete: 'organization-title' },
  { id: 'department', label: 'Department', placeholder: 'e.g. Sales & Partnerships', autoComplete: 'off' },
  { id: 'mobile', label: 'Mobile number', placeholder: 'e.g. +91 98765 43210', autoComplete: 'tel', type: 'tel' },
  { id: 'email', label: 'Work email', placeholder: 'e.g. priya.sharma@aladdin365.com', autoComplete: 'email', type: 'email', required: true },
  { id: 'website', label: 'Website', placeholder: BRAND.website, autoComplete: 'url', type: 'text' }
];

function loadSavedDetails() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_DETAILS };
    const parsed = JSON.parse(raw);
    const details = { ...EMPTY_DETAILS };
    Object.keys(details).forEach((key) => {
      if (typeof parsed[key] === 'string') details[key] = parsed[key];
    });
    return details;
  } catch {
    return { ...EMPTY_DETAILS };
  }
}

function saveDetails(details) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(details));
  } catch {
    // Storage may be unavailable (private mode); the app still works without it.
  }
}

/** Scales the fixed-width signature down to fit narrow preview frames. */
function useFitScale(frameRef, contentRef, deps) {
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState('auto');

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!frame || !content) return undefined;

    const update = () => {
      const styles = window.getComputedStyle(frame);
      const available =
        frame.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
      const next = Math.min(1, available / SIGNATURE_WIDTH);
      setScale(next);
      setHeight(next < 1 ? `${Math.ceil(content.scrollHeight * next)}px` : 'auto');
    };

    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    observer.observe(content);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { scale, height };
}

export default function App() {
  const [details, setDetails] = useState(loadSavedDetails);
  const [touched, setTouched] = useState({});
  const [device, setDevice] = useState('desktop');
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const frameRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    saveDetails(details);
  }, [details]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const logoUrl = useMemo(() => getSignatureLogoUrl(), []);
  const localMode = useMemo(() => isLocalEnvironment(), []);

  const signatureHtml = useMemo(
    () => buildSignatureHtml(details, { logoSrc: logoUrl }),
    [details, logoUrl]
  );
  const plainText = useMemo(() => buildSignaturePlainText(details), [details]);

  const { scale, height } = useFitScale(frameRef, contentRef, [signatureHtml, device]);

  const emailValid = isValidEmail(details.email);
  const missingRequired = FIELDS.filter((f) => f.required && !details[f.id].trim());

  const showToast = useCallback((message, tone = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setDetails((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const checkReady = () => {
    if (!emailValid) {
      setTouched((prev) => ({ ...prev, email: true }));
      showToast('Please enter a valid work email address.', 'error');
      return false;
    }
    if (missingRequired.length) {
      setTouched((prev) => {
        const next = { ...prev };
        missingRequired.forEach((f) => {
          next[f.id] = true;
        });
        return next;
      });
      showToast(`Please fill in: ${missingRequired.map((f) => f.label.toLowerCase()).join(', ')}.`, 'error');
      return false;
    }
    return true;
  };

  const handleCopyRich = async () => {
    if (!checkReady()) return;
    const ok = await copyRichHtml(signatureHtml, plainText);
    showToast(
      ok
        ? 'Signature copied. Paste it into the Outlook or Gmail signature editor.'
        : 'Copy failed. Select the preview, then press Ctrl+C (Cmd+C on Mac).',
      ok ? 'success' : 'error'
    );
  };

  const handleCopyHtml = async () => {
    if (!checkReady()) return;
    const ok = await copyPlainText(signatureHtml);
    showToast(ok ? 'HTML code copied to the clipboard.' : 'Copy failed. Please try again.', ok ? 'success' : 'error');
  };

  const handleDownload = () => {
    if (!checkReady()) return;
    downloadTextFile(signatureFileName(details), buildSignatureDocument(details, { logoSrc: logoUrl }));
    showToast('Signature file downloaded.');
  };

  const handleReset = () => {
    setDetails({ ...EMPTY_DETAILS });
    setTouched({});
    showToast('Form reset to the default values.', 'info');
  };

  const handleClear = () => {
    setDetails(Object.fromEntries(Object.keys(EMPTY_DETAILS).map((key) => [key, ''])));
    setTouched({});
    showToast('All fields cleared.', 'info');
  };

  const fieldError = (field) => {
    if (!touched[field.id]) return '';
    if (field.required && !details[field.id].trim()) return `${field.label} is required.`;
    if (field.id === 'email' && !emailValid) return 'Enter a valid email address.';
    return '';
  };

  return (
    <div className="app">
      <header className="site-header">
        <div className="container header-inner">
          <img className="header-logo" src={APP_LOGO} alt="Aladdin365" width="150" height="48" />
          <div className="header-text">
            <span className="header-title">Email Signature Generator</span>
            <span className="header-sub">Official signature for Outlook and Gmail</span>
          </div>
        </div>
      </header>

      <main className="container main">
        <section className="intro">
          <h1>Create your Aladdin365 email signature</h1>
          <p>
            Enter your details, check the preview, then copy the signature and paste it into your
            email client&rsquo;s signature settings.
          </p>
        </section>

        <div className="layout">
          <section className="card form-card" aria-labelledby="details-heading">
            <div className="card-head">
              <h2 id="details-heading">Your details</h2>
              <span className="card-note">
                <span className="req">*</span> Required
              </span>
            </div>

            <form className="form" onSubmit={(e) => e.preventDefault()} noValidate>
              {FIELDS.map((field) => {
                const error = fieldError(field);
                return (
                  <div className={`field${error ? ' has-error' : ''}`} key={field.id}>
                    <label htmlFor={field.id}>
                      {field.label}
                      {field.required && <span className="req"> *</span>}
                    </label>
                    <input
                      id={field.id}
                      name={field.id}
                      type={field.type || 'text'}
                      value={details[field.id]}
                      placeholder={field.placeholder}
                      autoComplete={field.autoComplete}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      maxLength={120}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? `${field.id}-error` : undefined}
                    />
                    {error && (
                      <span className="field-error" id={`${field.id}-error`}>
                        {error}
                      </span>
                    )}
                  </div>
                );
              })}

              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={handleReset}>
                  Reset
                </button>
                <button type="button" className="btn btn-ghost" onClick={handleClear}>
                  Clear form
                </button>
              </div>
            </form>
          </section>

          <section className="card preview-card" aria-labelledby="preview-heading">
            <div className="card-head">
              <h2 id="preview-heading">Preview</h2>
              <div className="segmented" role="group" aria-label="Preview width">
                <button
                  type="button"
                  className={device === 'desktop' ? 'active' : ''}
                  aria-pressed={device === 'desktop'}
                  onClick={() => setDevice('desktop')}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  className={device === 'mobile' ? 'active' : ''}
                  aria-pressed={device === 'mobile'}
                  onClick={() => setDevice('mobile')}
                >
                  Mobile
                </button>
              </div>
            </div>

            <div className="mail-mock">
              <div className="mail-mock-bar">
                <span className="dot" />
                <span className="dot" />
                <span className="dot" />
                <span className="mail-mock-title">New message</span>
              </div>
              <div className="mail-mock-body">
                <div className={`preview-frame ${device}`} ref={frameRef}>
                  <p className="mail-mock-text">Best regards,</p>
                  <div className="signature-scale" style={{ height }}>
                    <div
                      ref={contentRef}
                      className="signature-output"
                      style={{ transform: `scale(${scale})`, width: `${SIGNATURE_WIDTH}px` }}
                      dangerouslySetInnerHTML={{ __html: signatureHtml }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="copy-actions">
              <button type="button" className="btn btn-primary" onClick={handleCopyRich}>
                Copy signature for Outlook / Gmail
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleCopyHtml}>
                Copy HTML code
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleDownload}>
                Download .htm
              </button>
            </div>

            {localMode && (
              <p className="notice" role="note">
                You are running the generator locally. The logo will only appear for recipients when
                the signature is copied from the deployed site, or when <code>VITE_ASSET_BASE_URL</code>{' '}
                is set to the public site address.
              </p>
            )}
          </section>
        </div>

        <section className="card help" aria-labelledby="help-heading">
          <h2 id="help-heading">How to add your signature</h2>
          <div className="help-grid">
            <div className="help-item">
              <h3>Outlook (web and new Outlook)</h3>
              <ol>
                <li>Click <strong>Copy signature for Outlook / Gmail</strong>.</li>
                <li>Open <strong>Settings → Account → Signatures</strong>.</li>
                <li>Create a new signature, paste with Ctrl+V (Cmd+V) and save.</li>
                <li>Choose it as the default for new messages and replies.</li>
              </ol>
            </div>
            <div className="help-item">
              <h3>Outlook desktop (Windows)</h3>
              <ol>
                <li>Click <strong>Copy signature for Outlook / Gmail</strong>.</li>
                <li>Open <strong>File → Options → Mail → Signatures</strong>.</li>
                <li>Click <strong>New</strong>, name it and paste into the editor.</li>
                <li>Set the default signatures and click <strong>OK</strong>.</li>
              </ol>
            </div>
            <div className="help-item">
              <h3>Gmail</h3>
              <ol>
                <li>Click <strong>Copy signature for Outlook / Gmail</strong>.</li>
                <li>Open <strong>Settings (gear) → See all settings → General</strong>.</li>
                <li>Under <strong>Signature</strong>, create a new one and paste.</li>
                <li>Set the signature defaults, then <strong>Save Changes</strong> at the bottom.</li>
              </ol>
            </div>
          </div>
          <p className="help-foot">
            Tip: paste with the normal paste command, not &ldquo;paste as plain text&rdquo;, so the
            formatting and logo are kept.
          </p>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-tagline">{BRAND.tagline}</span>
          <span className="footer-sep" aria-hidden="true" />
          <span className="footer-motto">{BRAND.motto}</span>
          <span className="footer-social">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${BRAND.companyName} on ${link.label}`}
                title={link.label}
              >
                <img src={link.icon} alt="" width="22" height="22" />
              </a>
            ))}
          </span>
        </div>
      </footer>

      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toast && <div className={`toast ${toast.tone}`}>{toast.message}</div>}
      </div>
    </div>
  );
}
