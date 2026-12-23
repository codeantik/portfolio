"use client";
import { isValidEmail } from "@/utils/check-email";
import { useState } from "react";

function ContactForm() {
  const [error, setError] = useState({ email: false, required: false });
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [userInput, setUserInput] = useState({
    name: "",
    email: "",
    message: "",
  });

  const checkRequired = () => {
    if (userInput.email && userInput.message && userInput.name) {
      setError({ ...error, required: false });
    }
  };

  const handleSendMail = async (e) => {
    e.preventDefault();

    if (!userInput.email || !userInput.message || !userInput.name) {
      setError({ ...error, required: true });
      return;
    } else if (error.email) {
      return;
    } else {
      setError({ ...error, required: false });
    };

    try {
      setIsLoading(true);
      setNote("");
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userInput),
      });
      if (!res.ok) throw new Error();

      setNote("Sent. It is in his coat pocket now.");
      setSent(true);
      setUserInput({
        name: "",
        email: "",
        message: "",
      });
    } catch {
      setNote("The letter did not get through. Please try again, or email me directly.");
    } finally {
      setIsLoading(false);
    };
  };

  return (
    <form noValidate onSubmit={handleSendMail} className={`letter lg:rotate-1 ${sent ? "letter-gone" : ""}`} onAnimationEnd={(e) => e.target === e.currentTarget && setSent(false)}>
      <p className="font-brush text-4xl font-bold">Dear Ankit,</p>

      <div className="mt-6 grid gap-6 text-xl sm:grid-cols-2">
        <label>
          My name is
          <input className="letter-field" type="text" autoComplete="name" maxLength="100" required value={userInput.name} onChange={(e) => setUserInput({ ...userInput, name: e.target.value })} onBlur={checkRequired} />
        </label>
        <label>
          Write back to me at
          <input
            className="letter-field"
            type="email"
            autoComplete="email"
            maxLength="100"
            required
            value={userInput.email}
            aria-invalid={error.email}
            aria-describedby="contact-email-error"
            onChange={(e) => setUserInput({ ...userInput, email: e.target.value })}
            onBlur={() => {
              checkRequired();
              setError({ ...error, email: Boolean(userInput.email) && !isValidEmail(userInput.email) });
            }}
          />
          <span id="contact-email-error" role="alert" className="text-lg font-semibold text-blood">{error.email && "That address does not look right."}</span>
        </label>
        <label className="sm:col-span-2">
          I am writing about
          <textarea className="letter-field resize-none" name="message" rows="5" maxLength="500" required value={userInput.message} onChange={(e) => setUserInput({ ...userInput, message: e.target.value })} onBlur={checkRequired} />
        </label>
      </div>

      <div className="mt-6 flex items-center justify-between gap-6">
        <p role="alert" className="text-lg font-semibold text-blood">{error.required ? "The letter needs a name, an address and a few words." : note}</p>
        <button type="submit" disabled={isLoading} aria-label={isLoading ? "Sending" : "Send message"} className="seal shrink-0">
          <svg aria-hidden="true" viewBox="0 0 40 24" className="mb-1 w-9 fill-paper"><path d="M2 12Q20 -5 38 12Q20 29 2 12Z" /><circle cx="20" cy="12" r="6" className="fill-blood" /></svg>
          {isLoading ? "Sending" : "Send"}
        </button>
      </div>
    </form>
  );
};

export default ContactForm;
