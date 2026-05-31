import React, { useState, useEffect, useRef } from "react";
import { useFormik } from "formik";
import * as yup from "yup";
import axios from "axios";
import { Header } from "./Header";
import { toast } from "react-toastify";
import { ChevronDown, Check } from "lucide-react";

const MEMBERSHIP_FEES = 2500;

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:3001";

const membershipTypes = [
  { label: "Associate Member", value: "Associate Member" },
  { label: "Permanent Member", value: "Permanent Member" },
];

// ── Reusable Custom Dropdown ──
const CustomSelect = ({
  options,
  value,
  onChange,
  onBlur,
  placeholder,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selectedOption = options.find((o) => o.value === value);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setOpen(false);
    if (onBlur) onBlur();
  };

  return (
    <div className="relative w-full" ref={ref}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`w-full flex items-center justify-between px-4 py-2.5 rounded border bg-white text-sm transition-all duration-300
          ${disabled ? "bg-gray-100 cursor-not-allowed text-gray-400" : "cursor-pointer"}
          ${open ? "border-[#EF742C] ring-2 ring-[#EF742C]/20" : "border-gray-300 hover:border-[#EF742C]"}`}
      >
        <span className={selectedOption ? "text-gray-800 font-medium" : "text-gray-400"}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={18}
          className={`transition-all duration-300 flex-shrink-0 ${open ? "rotate-180 text-[#EF742C]" : "text-gray-400"}`}
        />
      </button>

      <div
        className={`absolute top-full left-0 mt-1.5 w-full origin-top rounded-xl border border-gray-200 bg-white shadow-xl overflow-hidden z-50 transition-all duration-300 ease-out
          ${open ? "opacity-100 scale-100 translate-y-0 pointer-events-auto" : "opacity-0 scale-95 -translate-y-2 pointer-events-none"}`}
      >
        <div className="py-1">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSelect(option.value)}
              className={`w-full flex items-center justify-between px-4 py-2.5 text-left text-sm transition-all duration-150
                ${value === option.value
                  ? "bg-orange-50 text-[#EF742C] font-medium"
                  : "text-gray-700 hover:bg-gray-50"
                }`}
            >
              <span>{option.label}</span>
              {value === option.value && <Check size={16} className="text-[#EF742C]" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Reusable Custom Date Picker ──
const CustomDatePicker = ({
  value,
  onChange,
  onBlur,
  placeholder = "Select Date",
  disabled = false,
  maxDate = "",
}) => {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(
    () => (value ? new Date(value).getFullYear() : new Date().getFullYear()),
  );
  const [viewMonth, setViewMonth] = useState(
    () => (value ? new Date(value).getMonth() : new Date().getMonth()),
  );
  const [mode, setMode] = useState("day"); // "day" | "month" | "year"
  const ref = useRef(null);

  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setMode("day");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (value) {
      const d = new Date(value);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [value]);

  const formatDisplay = (val) => {
    if (!val) return "";
    const d = new Date(val);
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const handleDayClick = (day) => {
    const month = String(viewMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    const dateStr = `${viewYear}-${month}-${d}`;
    onChange(dateStr);
    if (onBlur) onBlur();
    setOpen(false);
    setMode("day");
  };

  const isSelected = (day) => {
    if (!value) return false;
    const month = String(viewMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return value === `${viewYear}-${month}-${d}`;
  };

  const isDisabled = (day) => {
    if (!maxDate) return false;
    const month = String(viewMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${viewYear}-${month}-${d}` > maxDate;
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const currentYear = new Date().getFullYear();
  const yearRange = Array.from({ length: 101 }, (_, i) => currentYear - 100 + i).reverse();

  const renderDayView = () => {
    const daysInMonth = getDaysInMonth(viewYear, viewMonth);
    const firstDay = getFirstDayOfMonth(viewYear, viewMonth);
    const cells = [];

    for (let i = 0; i < firstDay; i++) cells.push(<div key={`e-${i}`} />);

    for (let d = 1; d <= daysInMonth; d++) {
      const disabled = isDisabled(d);
      const selected = isSelected(d);
      cells.push(
        <button
          key={d}
          type="button"
          disabled={disabled}
          onClick={() => handleDayClick(d)}
          className={`w-8 h-8 rounded-full text-xs font-medium transition-all duration-150 flex items-center justify-center
            ${selected ? "bg-[#EF742C] text-white" : ""}
            ${!selected && !disabled ? "hover:bg-orange-50 hover:text-[#EF742C] text-gray-700" : ""}
            ${disabled ? "text-gray-300 cursor-not-allowed" : "cursor-pointer"}`}
        >
          {d}
        </button>,
      );
    }
    return cells;
  };

  return (
    <div className="relative w-full" ref={ref}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={`w-full flex items-center justify-between px-4 py-2.5 rounded border bg-white text-sm transition-all duration-300
          ${disabled ? "bg-gray-100 cursor-not-allowed text-gray-400" : "cursor-pointer"}
          ${open ? "border-[#EF742C] ring-2 ring-[#EF742C]/20" : "border-gray-300 hover:border-[#EF742C]"}`}
      >
        <span className={value ? "text-gray-800 font-medium" : "text-gray-400"}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <ChevronDown
          size={18}
          className={`transition-all duration-300 flex-shrink-0 ${open ? "rotate-180 text-[#EF742C]" : "text-gray-400"}`}
        />
      </button>

      {/* Calendar panel */}
      <div
        className={`absolute top-full left-0 mt-1.5 w-72 origin-top rounded-xl border border-gray-200 bg-white shadow-xl overflow-hidden z-50 transition-all duration-300 ease-out
          ${open ? "opacity-100 scale-100 translate-y-0 pointer-events-auto" : "opacity-0 scale-95 -translate-y-2 pointer-events-none"}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <button
            type="button"
            onClick={prevMonth}
            className="p-1 rounded-full hover:bg-orange-50 text-gray-500 hover:text-[#EF742C] transition-colors"
          >
            <ChevronDown size={16} className="rotate-90" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode(mode === "month" ? "day" : "month")}
              className="text-sm font-semibold text-gray-800 hover:text-[#EF742C] transition-colors px-1 py-0.5 rounded hover:bg-orange-50"
            >
              {MONTHS[viewMonth]}
            </button>
            <button
              type="button"
              onClick={() => setMode(mode === "year" ? "day" : "year")}
              className="text-sm font-semibold text-gray-800 hover:text-[#EF742C] transition-colors px-1 py-0.5 rounded hover:bg-orange-50"
            >
              {viewYear}
            </button>
          </div>

          <button
            type="button"
            onClick={nextMonth}
            className="p-1 rounded-full hover:bg-orange-50 text-gray-500 hover:text-[#EF742C] transition-colors"
          >
            <ChevronDown size={16} className="-rotate-90" />
          </button>
        </div>

        {/* Month picker */}
        {mode === "month" && (
          <div className="grid grid-cols-3 gap-2 p-3">
            {MONTHS.map((m, i) => (
              <button
                key={m}
                type="button"
                onClick={() => { setViewMonth(i); setMode("day"); }}
                className={`py-2 rounded-lg text-xs font-medium transition-all duration-150
                  ${viewMonth === i
                    ? "bg-[#EF742C] text-white"
                    : "text-gray-700 hover:bg-orange-50 hover:text-[#EF742C]"
                  }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}

        {/* Year picker */}
        {mode === "year" && (
          <div className="max-h-48 overflow-y-auto p-2">
            <div className="grid grid-cols-3 gap-1">
              {yearRange.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => { setViewYear(y); setMode("day"); }}
                  className={`py-2 rounded-lg text-xs font-medium transition-all duration-150
                    ${viewYear === y
                      ? "bg-[#EF742C] text-white"
                      : "text-gray-700 hover:bg-orange-50 hover:text-[#EF742C]"
                    }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Day grid */}
        {mode === "day" && (
          <div className="p-3">
            <div className="grid grid-cols-7 mb-1">
              {DAYS.map((d) => (
                <div key={d} className="w-8 h-6 flex items-center justify-center text-xs font-semibold text-[#EF742C]">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-1">{renderDayView()}</div>
          </div>
        )}

        {/* Today button */}
        {mode === "day" && (
          <div className="border-t border-gray-100 px-3 py-2 flex justify-center">
            <button
              type="button"
              onClick={() => {
                const today = new Date().toISOString().split("T")[0];
                if (!maxDate || today <= maxDate) {
                  onChange(today);
                  if (onBlur) onBlur();
                  setOpen(false);
                  setMode("day");
                }
              }}
              className="text-xs font-semibold text-[#EF742C] hover:underline"
            >
              Today
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const AddMember = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isFormCompleted, setIsFormCompleted] = useState(false);
  const [membershipInput, setmembershipInput] = useState("");
  // const [fullmembershipid, setFullmembershipid] = useState("");

  // const projects = [
  //   { name: "New City", code: "NCG" },
  //   { name: "New City 1", code: "NCS" },
  // ];

  // const projectOptions = projects.map((p) => ({ label: p.name, value: p.name }));
  const membershipTypeOptions = membershipTypes.map((t) => ({ label: t.label, value: t.value }));

  // ── Step 1 ──
  const formikStep1 = useFormik({
    initialValues: {
      Name: "",
      ProjectName: "",
      membership_id: "",
      MembershipType: "",
      ApplicationNumber: "",
      MembershipDay: "",
      MembershipFees: "",
      MobileNumber: "",
      Email: "",
      Image: null,
    },
    validationSchema: yup.object({
      Name: yup
        .string()
        .required("Name is required")
        .min(3, "Minimum 3 characters required")
        .matches(/^[A-Za-z\s]+$/, "Only letters allowed"),
      // ProjectName: yup.string().required("Project Name is required"),
      membership_id: yup
        .string()
        .required("Membershipid should not be null"),
      MembershipType: yup.string().required("Membership type is required"),
      ApplicationNumber: yup.string().required("Application number is required"),
      MembershipDay: yup
        .date()
        .required("Membership day is required")
        .typeError("Please select a valid date"),
      MembershipFees: yup
        .number()
        .required("Membership fees is required")
        .positive("Must be greater than 0"),
      MobileNumber: yup
        .string()
        .required("Mobile number is required")
        .matches(/^(\+91|0)?[6-9]\d{9}$/, "Enter valid 10-digit number"),
      Email: yup.string().required("Email is required").email("Enter valid email"),
      Image: yup.mixed().nullable().notRequired(),
    }),
    onSubmit: (values) => {
      console.log("Step 1:", values);
      setCurrentStep(2);
    },
  });

  useEffect(() => {
    if (formikStep1.values.MembershipType) {
      formikStep1.setFieldValue("MembershipFees", MEMBERSHIP_FEES);
    } else {
      formikStep1.setFieldValue("MembershipFees", "");
    }
  }, [formikStep1.values.MembershipType]);

  // useEffect(() => {
  //   if (formikStep1.values.ProjectName && membershipInput) {
  //     const selectedProject = projects.find(
  //       (p) => p.name === formikStep1.values.ProjectName,
  //     );
  //     if (selectedProject) {
  //       const paddedNumber = membershipInput.padStart(3, "0");
  //       const fullNumber = `${selectedProject.code}-${paddedNumber}`;
  //       setFullmembershipid(fullNumber);
  //       formikStep1.setFieldValue("membershipid", fullNumber);
  //     }
  //   } else {
  //     setFullmembershipid("");
  //     formikStep1.setFieldValue("membershipid", "");
  //   }
  // }, [formikStep1.values.ProjectName, membershipInput]);

  const handlemembershipInputChange = (e) => {
  const value = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  setmembershipInput(value);
  formikStep1.setFieldValue("membership_id", value);
};

  // ── Step 2 ──
  const formikStep2 = useFormik({
    initialValues: {
      AadharNumber: "",
      DOB: "",
      FatherName: "",
      BirthPlace: "",
      AlternateMobileNumber: "",
      AlternateEmail: "",
      PermanentAddress: "",
      CorrespondenceAddress: "",
      PanCard: null,
      AadharCard: null,
      ApplicationDoc: null,
    },
    validationSchema: yup.object({
      AadharNumber: yup
        .string()
        .required("Aadhar number is required")
        .matches(/^\d{4}\s?\d{4}\s?\d{4}$/, "Enter valid 12-digit Aadhar number"),
      DOB: yup
        .date()
        .required("Date of birth is required")
        .max(new Date(), "Future date not allowed")
        .typeError("Please select valid date"),
      FatherName: yup
        .string()
        .required("Father name is required")
        .matches(/^[A-Za-z\s]+$/, "Only letters allowed"),
      BirthPlace: yup.string().matches(/^[A-Za-z\s]+$/, "Only letters allowed"),
      AlternateMobileNumber: yup
        .string()
        .required("Alternate mobile number is required")
        .matches(/^(\+91|0)?[6-9]\d{9}$/, "Enter valid 10-digit number"),
      AlternateEmail: yup
        .string()
        .required("Alternate email is required")
        .email("Enter valid email"),
      PermanentAddress: yup
        .string()
        .required("Permanent address is required")
        .min(10, "Minimum 10 characters required"),
      CorrespondenceAddress: yup
        .string()
        .required("Correspondence address is required")
        .min(10, "Minimum 10 characters required"),
      PanCard: yup.mixed().nullable().notRequired(),
      AadharCard: yup.mixed().nullable().notRequired(),
      ApplicationDoc: yup.mixed().nullable().notRequired(),
    }),
    onSubmit: (values) => {
      console.log("Step 2:", values);
      setCurrentStep(3);
    },
  });

  // ── Step 3 ──
  const formikStep3 = useFormik({
    initialValues: {
      NomineeName: "",
      NomineeMobileNumber: "",
      NomineeAge: "",
      NomineeRelationship: "",
      NomineeAddress: "",
      AgreeTermsConditions: false,
      AgreeCommunication: false,
    },
    validationSchema: yup.object({
      NomineeName: yup
        .string()
        .required("Nominee name is required")
        .matches(/^[A-Za-z\s]+$/, "Only letters allowed"),
      NomineeMobileNumber: yup
        .string()
        .required("Nominee mobile number is required")
        .matches(/^(\+91|0)?[6-9]\d{9}$/, "Enter valid 10-digit number"),
      NomineeAge: yup
        .number()
        .required("Nominee age is required")
        .positive("Must be greater than 0")
        .integer("No decimals allowed")
        .min(18, "Nominee must be at least 18 years old")
        .max(100, "Invalid age"),
      NomineeRelationship: yup
        .string()
        .required("Nominee relationship is required")
        .matches(/^[A-Za-z\s]+$/, "Only letters allowed"),
      NomineeAddress: yup
        .string()
        .required("Nominee address is required")
        .min(10, "Minimum 10 characters required"),
      AgreeTermsConditions: yup
        .boolean()
        .oneOf([true], "You must agree to terms and conditions"),
      AgreeCommunication: yup
        .boolean()
        .oneOf([true], "You must agree to communications"),
    }),
    onSubmit: async (values) => {
      const finalData = {
        name: formikStep1.values.Name,
        membership_id: formikStep1.values.membership_id,
        membershiptype: formikStep1.values.MembershipType,
        applicationno: String(formikStep1.values.ApplicationNumber),
        date: new Date(),
        membershipday: formikStep1.values.MembershipDay,
        membershipfees: String(formikStep1.values.MembershipFees),
        mobile: String(formikStep1.values.MobileNumber),
        email: formikStep1.values.Email,
        aadharnumber: formikStep2.values.AadharNumber.replace(/\s/g, ""),
        dob: formikStep2.values.DOB,
        father: formikStep2.values.FatherName,
        birthplace: formikStep2.values.BirthPlace,
        alternatemobile: String(formikStep2.values.AlternateMobileNumber),
        alternateemail: formikStep2.values.AlternateEmail,
        permanentaddress: formikStep2.values.PermanentAddress,
        correspondenceaddress: formikStep2.values.CorrespondenceAddress,
        nomineename: values.NomineeName,
        nomineenumber: String(values.NomineeMobileNumber),
        nomineeage: String(values.NomineeAge),
        nomineerelationship: values.NomineeRelationship,
        nomineeaddress: values.NomineeAddress,
        agreetermsconditions: values.AgreeTermsConditions,
        agreecommunication: values.AgreeCommunication,
      };

      try {
        const formData = new FormData();
        Object.entries(finalData).forEach(([key, value]) =>
          formData.append(key, value),
        );
        if (formikStep1.values.Image)
          formData.append("Image", formikStep1.values.Image);
        if (formikStep2.values.PanCard)
          formData.append("PanCard", formikStep2.values.PanCard);
        if (formikStep2.values.AadharCard)
          formData.append("AadharCard", formikStep2.values.AadharCard);
        if (formikStep2.values.ApplicationDoc)
          formData.append("ApplicationDoc", formikStep2.values.ApplicationDoc);

        const response = await axios.post(`${API_BASE}/add-members`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        console.log("Member added successfully:", response.data);
        toast.success("Member added successfully!");
        formikStep1.resetForm();
        formikStep2.resetForm();
        formikStep3.resetForm();
        setmembershipInput("");
        // setFullmembershipid("");
        setIsFormCompleted(false);
        setCurrentStep(1);
      } catch (error) {
        console.error("Error saving member:", error);
        if (error.response?.data?.message) {
          toast.error(`Error: ${error.response.data.message}`);
        } else {
          toast.error("Error adding member. Please try again.");
        }
      }
    },
  });

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) formikStep1.setFieldValue("Image", file);
  };

  const handleFileChange = (fieldName) => (e) => {
    const file = e.target.files[0];
    if (file) formikStep2.setFieldValue(fieldName, file);
  };

  const FileUploadField = ({ label, fieldName, accept = "image/*,.pdf", formik }) => (
    <div>
      <label className="block text-sm font-semibold text-gray-900 mb-2">{label}</label>
      <input
        type="file"
        id={fieldName}
        accept={accept}
        onChange={handleFileChange(fieldName)}
        className="hidden"
      />
      <label
        htmlFor={fieldName}
        className="flex items-center justify-between gap-3 border border-gray-300 px-4 py-2.5 w-full bg-white rounded text-sm cursor-pointer hover:bg-gray-50 hover:border-blue-400 transition-colors"
      >
        <span className={formik.values[fieldName] ? "text-gray-700 truncate" : "text-gray-400"}>
          {formik.values[fieldName] ? formik.values[fieldName].name : `Upload ${label}`}
        </span>
        <img src="/images/upload.svg" alt="upload" className="w-5 h-5 flex-shrink-0" />
      </label>
      {formik.values[fieldName] && (
        <div className="flex items-center justify-between mt-1">
          <span className="text-green-600 text-xs">✓ File selected</span>
          <button
            type="button"
            onClick={() => formik.setFieldValue(fieldName, null)}
            className="text-red-400 text-xs hover:text-red-600"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );

  const goToPreviousStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  return (
    <div>
      <Header />
      <div className="w-full min-h-screen pl-20 mb-10">
        <div className="w-full max-w-4xl">
          <h1 className="font-semibold text-2xl pt-[50px] pb-[40px]">Add Member Form</h1>

          {/* ── Progress Stepper ── */}
          <div className="mb-12 relative max-w-[602px]">
            <div className="absolute w-[502px] top-6 left-12 right-0 h-[2px] bg-[#EF742C]" />
            <div
              className="absolute top-6 left-0 h-[2px] bg-[#EF742C] transition-all duration-500"
              style={{ width: currentStep === 1 ? "0%" : currentStep === 2 ? "0%" : "0%" }}
            />
            <div className="flex justify-between relative z-10">
              <div className="flex flex-col items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold text-lg transition-all duration-300 ${currentStep >= 1 ? "bg-[#EF742C] text-white" : "bg-gray-300 text-white"}`}>
                  {isFormCompleted || currentStep > 1 ? "✓" : "1"}
                </div>
                <span className="text-sm mt-2 font-semibold text-dark">Membership Details</span>
              </div>
              <div className="flex flex-col items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold text-lg transition-all duration-300 ${currentStep >= 2 ? "bg-[#EF742C] text-white" : "bg-gray-300 text-white"}`}>
                  {isFormCompleted || currentStep > 2 ? "✓" : "2"}
                </div>
                <span className="text-sm mt-2 font-semibold text-dark">Personal Details</span>
              </div>
              <div className="flex flex-col items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold text-lg transition-all duration-300 ${currentStep >= 3 ? "bg-[#EF742C] text-white" : "bg-gray-300 text-white"}`}>
                  {isFormCompleted ? "✓" : "3"}
                </div>
                <span className="text-sm mt-2 font-semibold text-dark">Nominee Details</span>
              </div>
            </div>
          </div>

          {/* ── Step 1 - Membership Details ── */}
          {currentStep === 1 && (
            <form onSubmit={formikStep1.handleSubmit} className="bg-[#EF742C]/10 rounded-xl p-[30px]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">

                {/* Name */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="Name"
                    onChange={formikStep1.handleChange}
                    onBlur={formikStep1.handleBlur}
                    value={formikStep1.values.Name}
                    placeholder="Enter member name"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep1.touched.Name && formikStep1.errors.Name && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.Name}</div>
                  )}
                </div>

                {/* Project Name */}
                {/* <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Project Name <span className="text-red-500">*</span>
                  </label>
                  <CustomSelect
                    options={projectOptions}
                    value={formikStep1.values.ProjectName}
                    onChange={(val) => formikStep1.setFieldValue("ProjectName", val)}
                    onBlur={() => formikStep1.setFieldTouched("ProjectName", true)}
                    placeholder="Select Project"
                  />
                  {formikStep1.touched.ProjectName && formikStep1.errors.ProjectName && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.ProjectName}</div>
                  )}
                </div> */}

                {/* Seniority Number */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    MembershipId <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="membership_id"
                    placeholder="Enter MembershipId"
                    value={membershipInput}
                    onChange={handlemembershipInputChange}
                    // onBlur={formikStep1.handleBlur}
                    onBlur={() => formikStep1.setFieldTouched("membership_id", true)}
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                  {/* {fullmembershipid && (
                    <div className="text-green-600 text-sm mt-1 font-semibold">
                      Generated: {fullmembershipid}
                    </div>
                  )} */}
                  {formikStep1.touched.membership_id && formikStep1.errors.membership_id && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.membership_id}</div>
                  )}
                </div>

                {/* Membership Type */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Membership Type <span className="text-red-500">*</span>
                  </label>
                  <CustomSelect
                    options={membershipTypeOptions}
                    value={formikStep1.values.MembershipType}
                    onChange={(val) => formikStep1.setFieldValue("MembershipType", val)}
                    onBlur={() => formikStep1.setFieldTouched("MembershipType", true)}
                    placeholder="Select Membership Type"
                  />
                  {formikStep1.touched.MembershipType && formikStep1.errors.MembershipType && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.MembershipType}</div>
                  )}
                </div>

                {/* Application Number */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Application Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="ApplicationNumber"
                    onChange={formikStep1.handleChange}
                    onBlur={formikStep1.handleBlur}
                    value={formikStep1.values.ApplicationNumber}
                    placeholder="Enter Application No."
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep1.touched.ApplicationNumber && formikStep1.errors.ApplicationNumber && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.ApplicationNumber}</div>
                  )}
                </div>

                {/* Membership Date — CustomDatePicker */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Membership Date <span className="text-red-500">*</span>
                  </label>
                  <CustomDatePicker
                    value={formikStep1.values.MembershipDay}
                    onChange={(val) => formikStep1.setFieldValue("MembershipDay", val)}
                    onBlur={() => formikStep1.setFieldTouched("MembershipDay", true)}
                    placeholder="Select Membership Date"
                  />
                  {formikStep1.touched.MembershipDay && formikStep1.errors.MembershipDay && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.MembershipDay}</div>
                  )}
                </div>

                {/* Membership Fees */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Membership Fees <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="MembershipFees"
                      value={formikStep1.values.MembershipFees}
                      readOnly
                      placeholder="Auto-filled on type selection"
                      className="border border-gray-300 px-4 py-2.5 w-full bg-gray-50 text-gray-700 focus:outline-none rounded text-sm cursor-not-allowed"
                    />
                    {formikStep1.values.MembershipFees && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-green-600 text-xs font-semibold">
                        ₹{Number(formikStep1.values.MembershipFees).toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                  {!formikStep1.values.MembershipType && (
                    <p className="text-gray-400 text-xs mt-1">Select a membership type to auto-fill fees</p>
                  )}
                  {formikStep1.touched.MembershipFees && formikStep1.errors.MembershipFees && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.MembershipFees}</div>
                  )}
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="MobileNumber"
                    onChange={formikStep1.handleChange}
                    onBlur={formikStep1.handleBlur}
                    value={formikStep1.values.MobileNumber}
                    placeholder="Enter Mobile No."
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep1.touched.MobileNumber && formikStep1.errors.MobileNumber && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.MobileNumber}</div>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="Email"
                    onChange={formikStep1.handleChange}
                    onBlur={formikStep1.handleBlur}
                    value={formikStep1.values.Email}
                    placeholder="Enter Member Email"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep1.touched.Email && formikStep1.errors.Email && (
                    <div className="text-red-500 text-xs mt-1">{formikStep1.errors.Email}</div>
                  )}
                </div>

                {/* Image Upload */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Image</label>
                  <input
                    type="file"
                    id="imageUpload"
                    accept="image/*"
                    onChange={handleImageChange}
                    onBlur={formikStep1.handleBlur}
                    className="hidden"
                  />
                  <label
                    htmlFor="imageUpload"
                    className="flex items-center justify-between gap-3 border border-gray-300 px-4 py-2.5 w-full bg-white rounded text-sm cursor-pointer hover:bg-gray-50 hover:border-blue-400 transition-colors"
                  >
                    <span className={formikStep1.values.Image ? "text-gray-700 truncate" : "text-gray-400"}>
                      {formikStep1.values.Image ? formikStep1.values.Image.name : "Upload Image"}
                    </span>
                    <img src="/images/upload.svg" alt="upload" />
                  </label>
                  {formikStep1.values.Image && (
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-green-600 text-xs">✓ File selected</span>
                      <button
                        type="button"
                        onClick={() => formikStep1.setFieldValue("Image", null)}
                        className="text-red-400 text-xs hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end mt-8">
                <button
                  type="submit"
                  className="bg-gradient-to-r from-orange-200 via-orange-500 to-orange-600 hover:opacity-90 text-white font-semibold px-12 py-2.5 rounded-full shadow-md hover:shadow-lg transition-all uppercase text-sm tracking-wide"
                >
                  Next
                </button>
              </div>
            </form>
          )}

          {/* ── Step 2 - Personal Details ── */}
          {currentStep === 2 && (
            <form onSubmit={formikStep2.handleSubmit} className="bg-[#EF742C]/10 rounded-xl p-[30px]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">

                {/* Aadhar Number */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Aadhar Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="AadharNumber"
                    onChange={formikStep2.handleChange}
                    onBlur={formikStep2.handleBlur}
                    value={formikStep2.values.AadharNumber}
                    placeholder="Enter Aadhar No."
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep2.touched.AadharNumber && formikStep2.errors.AadharNumber && (
                    <div className="text-red-500 text-xs mt-1">{formikStep2.errors.AadharNumber}</div>
                  )}
                </div>

                {/* Date of Birth — CustomDatePicker */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Date of Birth <span className="text-red-500">*</span>
                  </label>
                  <CustomDatePicker
                    value={formikStep2.values.DOB}
                    onChange={(val) => formikStep2.setFieldValue("DOB", val)}
                    onBlur={() => formikStep2.setFieldTouched("DOB", true)}
                    placeholder="Select Date of Birth"
                    maxDate={new Date().toISOString().split("T")[0]}
                  />
                  {formikStep2.touched.DOB && formikStep2.errors.DOB && (
                    <div className="text-red-500 text-xs mt-1">{formikStep2.errors.DOB}</div>
                  )}
                </div>

                {/* Father Name */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Father / Husband Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="FatherName"
                    onChange={formikStep2.handleChange}
                    onBlur={formikStep2.handleBlur}
                    value={formikStep2.values.FatherName}
                    placeholder="Enter Spouse Name"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep2.touched.FatherName && formikStep2.errors.FatherName && (
                    <div className="text-red-500 text-xs mt-1">{formikStep2.errors.FatherName}</div>
                  )}
                </div>

                {/* Birth Place */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Birth Place</label>
                  <input
                    type="text"
                    name="BirthPlace"
                    onChange={formikStep2.handleChange}
                    onBlur={formikStep2.handleBlur}
                    value={formikStep2.values.BirthPlace}
                    placeholder="Enter Birth Place"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep2.touched.BirthPlace && formikStep2.errors.BirthPlace && (
                    <div className="text-red-500 text-xs mt-1">{formikStep2.errors.BirthPlace}</div>
                  )}
                </div>

                {/* Alternate Mobile */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Alternate Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="AlternateMobileNumber"
                    onChange={formikStep2.handleChange}
                    onBlur={formikStep2.handleBlur}
                    value={formikStep2.values.AlternateMobileNumber}
                    placeholder="Enter Alternate Mobile No."
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep2.touched.AlternateMobileNumber && formikStep2.errors.AlternateMobileNumber && (
                    <div className="text-red-500 text-xs mt-1">{formikStep2.errors.AlternateMobileNumber}</div>
                  )}
                </div>

                {/* Alternate Email */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Alternate Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="AlternateEmail"
                    onChange={formikStep2.handleChange}
                    onBlur={formikStep2.handleBlur}
                    value={formikStep2.values.AlternateEmail}
                    placeholder="Enter Alternate Email"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep2.touched.AlternateEmail && formikStep2.errors.AlternateEmail && (
                    <div className="text-red-500 text-xs mt-1">{formikStep2.errors.AlternateEmail}</div>
                  )}
                </div>

                {/* Permanent Address */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Permanent Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="PermanentAddress"
                    onChange={formikStep2.handleChange}
                    onBlur={formikStep2.handleBlur}
                    value={formikStep2.values.PermanentAddress}
                    placeholder="Enter Permanent Address"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep2.touched.PermanentAddress && formikStep2.errors.PermanentAddress && (
                    <div className="text-red-500 text-xs mt-1">{formikStep2.errors.PermanentAddress}</div>
                  )}
                </div>

                {/* Correspondence Address */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Correspondence Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="CorrespondenceAddress"
                    onChange={formikStep2.handleChange}
                    onBlur={formikStep2.handleBlur}
                    value={formikStep2.values.CorrespondenceAddress}
                    placeholder="Enter Correspondence Address"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep2.touched.CorrespondenceAddress && formikStep2.errors.CorrespondenceAddress && (
                    <div className="text-red-500 text-xs mt-1">{formikStep2.errors.CorrespondenceAddress}</div>
                  )}
                </div>

                <FileUploadField label="PAN Card" fieldName="PanCard" accept="image/*,.pdf" formik={formikStep2} />
                <FileUploadField label="Aadhar Card" fieldName="AadharCard" accept="image/*,.pdf" formik={formikStep2} />
                <div className="w-100">
                  <FileUploadField label="Application Document" fieldName="ApplicationDoc" accept="image/*,.pdf" formik={formikStep2} />
                </div>
              </div>

              <div className="flex justify-end mt-8 gap-4">
                <button
                  type="button"
                  onClick={goToPreviousStep}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold px-12 py-2.5 rounded-full shadow-md hover:shadow-lg transition-all uppercase text-sm tracking-wide"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="bg-gradient-to-r from-orange-200 via-orange-500 to-orange-600 hover:opacity-90 text-white font-semibold px-12 py-2.5 rounded-full shadow-md hover:shadow-lg transition-all uppercase text-sm tracking-wide"
                >
                  Next
                </button>
              </div>
            </form>
          )}

          {/* ── Step 3 - Nominee Details ── */}
          {currentStep === 3 && (
            <form onSubmit={formikStep3.handleSubmit} className="bg-[#EF742C]/10 rounded-xl p-[30px]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">

                {/* Nominee Name */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Nominee Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="NomineeName"
                    onChange={formikStep3.handleChange}
                    onBlur={formikStep3.handleBlur}
                    value={formikStep3.values.NomineeName}
                    placeholder="Enter Nominee Name"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep3.touched.NomineeName && formikStep3.errors.NomineeName && (
                    <div className="text-red-500 text-xs mt-1">{formikStep3.errors.NomineeName}</div>
                  )}
                </div>

                {/* Nominee Mobile */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Nominee Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="NomineeMobileNumber"
                    onChange={formikStep3.handleChange}
                    onBlur={formikStep3.handleBlur}
                    value={formikStep3.values.NomineeMobileNumber}
                    placeholder="Enter Nominee Mobile No."
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep3.touched.NomineeMobileNumber && formikStep3.errors.NomineeMobileNumber && (
                    <div className="text-red-500 text-xs mt-1">{formikStep3.errors.NomineeMobileNumber}</div>
                  )}
                </div>

                {/* Nominee Age */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Nominee Age <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="NomineeAge"
                    onChange={formikStep3.handleChange}
                    onBlur={formikStep3.handleBlur}
                    value={formikStep3.values.NomineeAge}
                    placeholder="Enter Nominee Age"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep3.touched.NomineeAge && formikStep3.errors.NomineeAge && (
                    <div className="text-red-500 text-xs mt-1">{formikStep3.errors.NomineeAge}</div>
                  )}
                </div>

                {/* Nominee Relationship */}
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Nominee Relationship <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="NomineeRelationship"
                    onChange={formikStep3.handleChange}
                    onBlur={formikStep3.handleBlur}
                    value={formikStep3.values.NomineeRelationship}
                    placeholder="Enter Nominee Relation"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep3.touched.NomineeRelationship && formikStep3.errors.NomineeRelationship && (
                    <div className="text-red-500 text-xs mt-1">{formikStep3.errors.NomineeRelationship}</div>
                  )}
                </div>

                {/* Nominee Address */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Nominee Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="NomineeAddress"
                    onChange={formikStep3.handleChange}
                    onBlur={formikStep3.handleBlur}
                    value={formikStep3.values.NomineeAddress}
                    placeholder="Enter Nominee Address"
                    className="border border-gray-300 px-4 py-2.5 w-full bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent rounded text-sm"
                  />
                  {formikStep3.touched.NomineeAddress && formikStep3.errors.NomineeAddress && (
                    <div className="text-red-500 text-xs mt-1">{formikStep3.errors.NomineeAddress}</div>
                  )}
                </div>

                {/* Agree Terms */}
                <div className="md:col-span-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      name="AgreeTermsConditions"
                      onChange={formikStep3.handleChange}
                      onBlur={formikStep3.handleBlur}
                      checked={formikStep3.values.AgreeTermsConditions}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-sm text-gray-700">
                      I agree to the terms and conditions <span className="text-red-500">*</span>
                    </span>
                  </label>
                  {formikStep3.touched.AgreeTermsConditions && formikStep3.errors.AgreeTermsConditions && (
                    <div className="text-red-500 text-xs mt-1">{formikStep3.errors.AgreeTermsConditions}</div>
                  )}
                </div>

                {/* Agree Communication */}
                <div className="md:col-span-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      name="AgreeCommunication"
                      onChange={formikStep3.handleChange}
                      onBlur={formikStep3.handleBlur}
                      checked={formikStep3.values.AgreeCommunication}
                      className="w-4 h-4 text-blue-600"
                    />
                    <span className="text-sm text-gray-700">
                      I agree to receive communications <span className="text-red-500">*</span>
                    </span>
                  </label>
                  {formikStep3.touched.AgreeCommunication && formikStep3.errors.AgreeCommunication && (
                    <div className="text-red-500 text-xs mt-1">{formikStep3.errors.AgreeCommunication}</div>
                  )}
                </div>
              </div>

              <div className="flex justify-end mt-8 gap-4">
                <button
                  type="button"
                  onClick={goToPreviousStep}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold px-12 py-2.5 rounded-full shadow-md hover:shadow-lg transition-all uppercase text-sm tracking-wide"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="bg-gradient-to-r from-orange-200 via-orange-500 to-orange-600 hover:opacity-90 text-white font-semibold px-12 py-2.5 rounded-full shadow-md hover:shadow-lg transition-all uppercase text-sm tracking-wide"
                >
                  Finish
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export { AddMember };
export default AddMember;