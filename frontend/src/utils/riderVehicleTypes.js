import { FaBicycle, FaCarSide, FaMotorcycle, FaTruck, FaWalking } from "react-icons/fa";

export const RIDER_VEHICLE_OPTIONS = [
  {
    value: "Motorbike",
    label: "Motorbike",
    description: "Boda and two-wheel delivery",
    Icon: FaMotorcycle,
    color: "#b45309",
    background: "#fff7ed",
  },
  {
    value: "Bicycle",
    label: "Bicycle",
    description: "Pedal-powered delivery",
    Icon: FaBicycle,
    color: "#047857",
    background: "#ecfdf5",
  },
  {
    value: "On foot",
    label: "On foot",
    description: "Walking and short-distance delivery",
    Icon: FaWalking,
    color: "#0f766e",
    background: "#f0fdfa",
  },
  {
    value: "Light vehicle",
    label: "Light vehicle",
    description: "Car or small van",
    Icon: FaCarSide,
    color: "#1d4ed8",
    background: "#eff6ff",
  },
  {
    value: "Heavy vehicle",
    label: "Heavy vehicle",
    description: "Truck or larger cargo vehicle",
    Icon: FaTruck,
    color: "#6d28d9",
    background: "#f5f3ff",
  },
];

export const getRiderVehicleOption = (vehicleType) => (
  RIDER_VEHICLE_OPTIONS.find((option) => option.value === vehicleType)
  || RIDER_VEHICLE_OPTIONS[0]
);
