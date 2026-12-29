import { useState } from "react";
import { Link } from "react-router-dom";
import { api, useUser } from "../shop";
import { Star } from "lucide-react";
export default function Reviews({ id, list, refresh }) {
  const user = useUser(),
    [rating, rate] = useState(5),
    [status, setStatus] = useState(""),
    [busy, lock] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    lock(true);
    try {
      await api("/reviews", "POST", {
        productId: id,
        rating,
        comment: form.elements.comment.value,
      });
      setStatus("Thank you for reviewing your purchase.");
      form.reset();
      refresh();
    } catch (e) {
      setStatus(
        e.status === 409
          ? "You have already reviewed this product."
          : e.message,
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section
      id="reviews"
      className="scroll-mt-40 border-t border-stone-200 pt-9 my-12 grid gap-8 md:grid-cols-2"
    >
      <div>
        <h2 className="text-2xl font-semibold">
          Customer reviews ({list.length})
        </h2>
        {!list.length && <p className="text-stone-500 mt-4">No reviews yet.</p>}
        {list.map((r) => (
          <article className="border-b border-stone-200 py-5" key={r._id}>
            <strong>{r.displayName}</strong>
            <span className="ml-3 text-amber-700">{r.rating} / 5</span>
            <p className="mt-2 whitespace-pre-wrap break-words">{r.comment}</p>
            <small>
              Verified purchase · {new Date(r.createdAt).toLocaleDateString()}
            </small>
          </article>
        ))}
      </div>
      <div className="bg-stone-50 rounded-2xl p-6">
        <h3 className="font-semibold text-lg">Write a review</h3>
        <p className="my-2 text-sm">
          Reviews are open after delivery and payment.
        </p>
        {user ? (
          <form onSubmit={submit}>
            <div className="flex mb-3">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  className="p-2 text-amber-600"
                  aria-label={n + " stars"}
                  aria-pressed={rating === n}
                  onClick={() => rate(n)}
                >
                  <Star fill={n <= rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <textarea
              className="bg-white p-3 border rounded-lg w-full border-stone-300"
              required
              maxLength={2000}
              rows={4}
              placeholder="How was the fit and feel?"
              name="comment"
              aria-label="Your review"
            />
            <button
              disabled={busy}
              className="px-5 py-3 mt-3 rounded-lg bg-teal-900 text-white"
            >
              Post review
            </button>
            <p role="status" className="mt-2">
              {status}
            </p>
          </form>
        ) : (
          <Link
            className="underline"
            to="/login"
            state={{ next: "/products/" + id + "#reviews" }}
          >
            Sign in to review
          </Link>
        )}
      </div>
    </section>
  );
}
