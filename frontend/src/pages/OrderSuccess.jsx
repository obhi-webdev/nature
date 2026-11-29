import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, PackageCheck, ArrowRight } from "lucide-react";

function getLastOrder() {
  try {
    return JSON.parse(
      sessionStorage.getItem("arisha_last_order")
    );
  } catch {
    return null;
  }
}

export default function OrderSuccess() {
  const location = useLocation();

  const order =
    location.state?.order || getLastOrder();

  if (!order?.orderId) {
    return (
      <main className="min-h-screen grid place-items-center p-6">
        <div className="text-center">
          <p>No order information available.</p>
          <Link to="/" className="primary-button mt-6">
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f6ef] flex items-center justify-center p-5">
      <section className="bg-white border border-green-100 rounded-3xl p-8 md:p-12 max-w-xl w-full text-center shadow-sm">

        <div className="w-24 h-24 bg-green-100 text-[#234d35] rounded-full mx-auto grid place-items-center mb-7">
          <CheckCircle2 size={48}/>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold">
          ধন্যবাদ!
        </h1>

        <h2 className="text-xl mt-3 font-semibold">
          আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে।
        </h2>

        <p className="text-gray-500 mt-4 leading-relaxed">
          আপনার অর্ডার এখন যাচাইয়ের অপেক্ষায় রয়েছে।
        </p>

        <div className="bg-[#f4f6ef] rounded-2xl p-6 my-8">
          <PackageCheck className="mx-auto text-[#234d35] mb-3" size={28}/>
          <p className="text-sm text-gray-500">Order ID</p>

          <p className="text-xl font-bold mt-2 break-all">
            {order.orderId}
          </p>

          <p className="mt-4 text-sm">
            Order Status: Pending Confirmation
          </p>

          <p className="mt-3 text-2xl font-bold text-[#234d35]">
            ৳{Number(order.pricing.total).toLocaleString("en-BD")}
          </p>

          <p className="text-sm text-gray-500 mt-2">
            Cash on Delivery
          </p>
        </div>

        <Link to="/" className="primary-button w-full">
          Continue Shopping
          <ArrowRight size={18}/>
        </Link>

      </section>
    </main>
  );
}
