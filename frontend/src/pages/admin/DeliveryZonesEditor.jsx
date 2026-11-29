import {
  Plus,
  Trash2,
  Truck,
  ArrowUp,
  ArrowDown
} from "lucide-react";

export default function DeliveryZonesEditor({
  zones = [],
  onChange
}) {
  function update(index, key, value) {
    onChange(
      zones.map((zone, i) =>
        i === index
          ? { ...zone, [key]: value }
          : zone
      )
    );
  }

  function addZone() {
    if (zones.length >= 100) return;

    onChange([
      ...zones,
      {
        id: crypto.randomUUID(),
        name: "",
        charge: 0,
        enabled: true
      }
    ]);
  }

  function removeZone(index) {
    if (!window.confirm("Delete this delivery zone?")) {
      return;
    }

    onChange(zones.filter((_, i) => i !== index));
  }

  function moveZone(index, direction) {
    const next = index + direction;

    if (next < 0 || next >= zones.length) return;

    const copy = [...zones];

    [copy[index], copy[next]] =
      [copy[next], copy[index]];

    onChange(copy);
  }

  const inputClass =
    "w-full mt-2 border border-gray-200 " +
    "rounded-xl p-3 text-sm";

  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-6">

      <div className="flex gap-3 items-center mb-3">
        <div className="bg-green-50 text-green-800 p-3 rounded-xl">
          <Truck size={23}/>
        </div>

        <div>
          <h3 className="text-lg font-bold">
            Delivery Settings
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Manage delivery divisions and charges.
          </p>
        </div>
      </div>

      <div className="flex justify-between text-sm text-gray-500 my-5">
        <span>{zones.length} delivery zones</span>

        <span>
          {zones.filter(zone => zone.enabled).length} active
        </span>
      </div>

      <div className="space-y-4">

        {zones.map((zone, index) => (
          <div
            key={zone.id}
            className="border border-gray-200 rounded-xl p-4"
          >
            <div className="flex flex-wrap gap-3 items-center justify-between">

              <span className="font-semibold text-sm">
                Delivery Zone {index + 1}
              </span>

              <div className="flex gap-3 items-center">

                <button
                  type="button"
                  aria-label="Move zone up"
                  disabled={index === 0}
                  onClick={() => moveZone(index, -1)}
                >
                  <ArrowUp size={16}/>
                </button>

                <button
                  type="button"
                  aria-label="Move zone down"
                  disabled={index === zones.length - 1}
                  onClick={() => moveZone(index, 1)}
                >
                  <ArrowDown size={16}/>
                </button>

                <button
                  type="button"
                  aria-label="Delete delivery zone"
                  className="text-red-600"
                  onClick={() => removeZone(index)}
                >
                  <Trash2 size={17}/>
                </button>
              </div>

            </div>

            <label className="block mt-4 text-sm">
              Division / Zone Name

              <input
                required
                maxLength={100}
                value={zone.name}
                className={inputClass}
                placeholder="যেমন: ময়মনসিংহের ভিতরে"
                onChange={e =>
                  update(index, "name", e.target.value)
                }
              />
            </label>

            <label className="block mt-4 text-sm">
              Delivery Charge (BDT)

              <input
                type="number"
                required
                min={0}
                max={10000}
                step="0.01"
                value={zone.charge}
                className={inputClass}
                onChange={e => update(
                  index,
                  "charge",
                  e.target.value === ""
                    ? ""
                    : Number(e.target.value)
                )}
              />
            </label>

            <label className="flex gap-3 items-center mt-5 text-sm">
              <input
                type="checkbox"
                checked={zone.enabled}
                className="accent-green-800 w-4 h-4"
                onChange={e =>
                  update(index, "enabled", e.target.checked)
                }
              />

              Enable this delivery zone
            </label>

            {zone.charge === 0 && (
              <p className="text-xs text-green-700 mt-3">
                Free delivery
              </p>
            )}
          </div>
        ))}

      </div>

      <button
        type="button"
        disabled={zones.length >= 100}
        onClick={addZone}
        className="outline-button w-full mt-5"
      >
        <Plus size={18}/>
        Add New Delivery Zone
      </button>

      {zones.filter(zone => zone.enabled).length === 0 && (
        <p className="bg-amber-50 text-amber-800 p-3 rounded-xl mt-4 text-sm">
          No active delivery zones. Customers cannot place orders.
        </p>
      )}

      <div className="bg-gray-50 rounded-xl p-4 mt-6">

        <h4 className="font-semibold text-sm mb-4">
          Customer Checkout Preview
        </h4>

        <div className="space-y-3">

          {zones.filter(zone => zone.enabled).map(zone => (
            <div
              key={zone.id}
              className="flex gap-3 items-center text-sm"
            >
              <span className="w-4 h-4 rounded-full border border-gray-400 shrink-0"/>

              <span className="flex-1">
                {zone.name || "New Delivery Zone"}
              </span>

              <strong>
                {zone.charge === 0
                  ? "Free"
                  : `৳${zone.charge}`}
              </strong>
            </div>
          ))}

        </div>
      </div>

      <p className="text-xs text-gray-500 mt-4">
        Save website settings to publish your changes.
      </p>

    </section>
  );
}
