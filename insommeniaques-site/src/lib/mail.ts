import "server-only";

export const mailReady = () => !!(process.env.BREVO_API_KEY && process.env.MAIL_FROM);

export async function sendMail(to: string, subject: string, textContent: string) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json" },
    body: JSON.stringify({ sender: { name: "Les Insommeniaques", email: process.env.MAIL_FROM }, to: [{ email: to }], subject, textContent }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Brevo a répondu ${res.status}`);
}
