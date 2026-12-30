import { useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Printer } from "lucide-react";
import { formatPKR as money } from "./products/utils/formatPKR";

export default function PrintOrder({ order }) {
  const [selected, select] = useState(false);
  const a = order.address;
  function print() {
    flushSync(() => select(true));
    window.addEventListener("afterprint", () => select(false), { once: true });
    window.print();
  }
  return <>
    <button type="button" onClick={print} className="inline-flex items-center gap-2">
      <Printer size={16} /> Print order
    </button>
    {selected && createPortal(
      <section className="order-sheet">
        <h1 className="text-2xl font-bold">Maryam Undergarments</h1>
        <p>Order #{order._id} · {new Date(order.createdAt).toLocaleDateString()}</p>
        <p className="capitalize">{order.status} · Cash on delivery · Payment {order.paymentStatus}</p>
        <h2 className="mt-6 font-bold">Deliver to</h2>
        <p>{a.name} · {a.phone}</p>
        <p>{[a.line1, a.line2, a.city, a.province, a.postalCode, a.country].filter(Boolean).join(", ")}</p>
        <table className="w-full mt-6 text-right">
          <thead><tr><th className="text-left">Item / variant</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
          <tbody>{order.items.map(i => <tr key={i._id}>
            <td className="text-left">{i.name} / {i.color} {i.size}</td>
            <td>{i.quantity}</td><td>{money(i.price)}</td><td>{money(i.price * i.quantity)}</td>
          </tr>)}</tbody>
        </table>
        <div className="text-right mt-5 break-inside-avoid">
          <p>Subtotal {money(order.subtotal)}</p>
          <p>Discount −{money(order.discount)}</p>
          <p>Shipping {money(order.shippingFee)}</p>
          <strong>Order total {money(order.total)}</strong>
        </div>
      </section>, document.body)}
  </>;
}
