import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { Textarea } from "@/common/components/ui/textarea";
import { SmartSelect } from "@/common/components/ui/smart-select";
import { RadioGroup, RadioGroupItem } from "@/common/components/ui/radio-group";
import {
  SchoolClassDropdown,
  BusRouteDropdown,
  DistanceSlabDropdown,
} from "@/common/components/shared/Dropdowns";
import { Button } from "@/common/components/ui/button";
import { EmployeeSelect } from "@/common/components/ui/employee-select";
import { ConfirmDialog } from "@/common/components/shared/ConfirmDialog";
import { Calendar } from "@/common/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/common/components/ui/popover";
import { useMemo, useState, memo, useCallback } from "react";
import { Save, Calendar as CalendarIcon, Info, Banknote, Check } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/common/utils";
import { HelpTooltip } from "@/common/components/shared/HelpTooltip";

const AADHAR_MAX_LENGTH = 12;
const MOBILE_LENGTH = 10;

function onlyDigits(value: string, maxLen: number): string {
  const digits = value.replaceAll(/\D/g, "").slice(0, maxLen);
  return digits;
}

function isAadharValid(value: string): boolean {
  if (!value.trim()) return true;
  return /^\d{1,12}$/.test(value.trim());
}

function isMobileValid(value: string): boolean {
  if (!value.trim()) return true;
  return /^\d{10}$/.test(value.trim());
}

type ReservationFormState = {
  student_name: string;
  aadhar_no: string;
  gender: string;
  dob: string;
  father_or_guardian_name: string;
  father_or_guardian_aadhar_no: string;
  father_or_guardian_mobile: string;
  father_or_guardian_occupation: string;
  mother_or_guardian_name: string;
  mother_or_guardian_aadhar_no: string;
  mother_or_guardian_mobile: string;
  mother_or_guardian_occupation: string;
  siblings: Array<{
    name: string;
    class_name: string;
    where: string;
    gender: string;
  }>;
  previous_class: string;
  previous_school_details: string;
  present_address: string;
  permanent_address: string;
  application_fee: string;
  class_name: string;
  preferred_class_id?: string;
  tuition_fee: string;
  book_fee: string;
  transport_required: boolean;
  preferred_transport_id: string;
  preferred_distance_slab_id: string;
  pickup_point: string;
  transport_fee: string;
  status: string;
  request_type: string;
  referred_by: string;
  referred_by_name: string;
  remarks: string;
  reservation_date: string; // yyyy-mm-dd
};

type RouteItem = { id: string; name: string; fee: number };
type ClassItem = { class_id: number; class_name: string };
type DistanceSlabItem = {
  slab_id: number;
  slab_name: string;
  min_distance: number;
  max_distance?: number | null;
  fee_amount: number;
};

export type ReservationFormProps = {
  form: ReservationFormState;
  setForm: (next: ReservationFormState) => void;
  classFee: number;
  transportFee: number;
  routes: RouteItem[];
  classes: ClassItem[];
  distanceSlabs: DistanceSlabItem[];
  onClassChange: (classId: string) => void;
  onDistanceSlabChange: (slabId: string) => void;
  onSave: (withPayment: boolean) => void;
  isEdit?: boolean;
  // Loading states for dropdowns
  isLoadingClasses?: boolean;
  isLoadingDistanceSlabs?: boolean;
  isLoadingRoutes?: boolean;
  // Handlers to trigger dropdown data fetching
  onDropdownOpen?: (dropdown: "classes" | "distanceSlabs" | "routes") => void;
};

// Initial form state - moved outside component for better performance
const initialFormState: ReservationFormState = {
  student_name: "",
  aadhar_no: "",
  gender: "",
  dob: "",
  father_or_guardian_name: "",
  father_or_guardian_aadhar_no: "",
  father_or_guardian_mobile: "",
  father_or_guardian_occupation: "",
  mother_or_guardian_name: "",
  mother_or_guardian_aadhar_no: "",
  mother_or_guardian_mobile: "",
  mother_or_guardian_occupation: "",
  siblings: [],
  previous_class: "",
  previous_school_details: "",
  present_address: "",
  permanent_address: "",
  application_fee: "",
  class_name: "",
  tuition_fee: "",
  book_fee: "",
  transport_required: false,
  preferred_transport_id: "0",
  preferred_distance_slab_id: "0",
  pickup_point: "",
  transport_fee: "",
  status: "PENDING",
  request_type: "WALK_IN",
  referred_by: "",
  referred_by_name: "",
  remarks: "",
  reservation_date: "",
};

// Memoized sibling row component
const SiblingRow = memo(
  ({
    sibling,
    index,
    onUpdate,
    onRemove,
  }: {
    sibling: {
      name: string;
      class_name: string;
      where: string;
      gender: string;
    };
    index: number;
    onUpdate: (
      index: number,
      field: "name" | "class_name" | "where" | "gender",
      value: string
    ) => void;
    onRemove: (index: number) => void;
  }) => (
    <div
      key={index}
      className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
    >
      <div className="md:col-span-2">
        <Label htmlFor={`sibling-name-${index}`}>Name</Label>
        <Input
          id={`sibling-name-${index}`}
          value={sibling.name || ""}
          onChange={(e) => onUpdate(index, "name", e.target.value)}
          placeholder="Sibling name"
        />
      </div>
      <div>
        <Label htmlFor={`sibling-class-${index}`}>Class</Label>
        <Input
          id={`sibling-class-${index}`}
          value={sibling.class_name || ""}
          onChange={(e) => onUpdate(index, "class_name", e.target.value)}
          placeholder="Class"
        />
      </div>
      <div>
        <Label htmlFor={`sibling-where-${index}`}>Where</Label>
        <Input
          id={`sibling-where-${index}`}
          value={sibling.where || ""}
          onChange={(e) => onUpdate(index, "where", e.target.value)}
          placeholder="School name"
        />
      </div>
      <div>
        <Label htmlFor={`sibling-gender-${index}`}>Gender</Label>
        <SmartSelect
          items={[
            { value: "MALE", label: "MALE" },
            { value: "FEMALE", label: "FEMALE" },
            { value: "OTHER", label: "OTHER" },
          ]}
          value={sibling.gender || "MALE"}
          onSelect={(value: string) => onUpdate(index, "gender", value)}
          placeholder="Select gender"
          radioLayout="horizontal"
        />
      </div>
      <div>
        <Button
          type="button"
          variant="destructive"
          onClick={() => onRemove(index)}
        >
          Remove
        </Button>
      </div>
    </div>
  )
);

SiblingRow.displayName = "SiblingRow";

// Memoized form section components
const StudentInfoSection = memo(
  ({
    form,
    setForm,
  }: {
    form: ReservationFormState;
    setForm: (next: ReservationFormState) => void;
  }) => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold border-b pb-2">
        Student Information
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="student_name" className="inline-flex items-center">
            Student Name *
            <HelpTooltip content="Enter the full name of the student as per official records." />
          </Label>
          <Input
            id="student_name"
            value={form.student_name}
            onChange={(e) => setForm({ ...form, student_name: e.target.value })}
            placeholder="Enter student full name"
          />
        </div>
        <div>
          <Label htmlFor="aadhar_no" className="inline-flex items-center">
            Aadhar No
            <HelpTooltip content="Enter the 12-digit unique identification number (UIDAI) of the student." />
          </Label>
          <Input
            id="aadhar_no"
            value={form.aadhar_no}
            maxLength={AADHAR_MAX_LENGTH}
            onChange={(e) =>
              setForm({ ...form, aadhar_no: onlyDigits(e.target.value, AADHAR_MAX_LENGTH) })
            }
            placeholder="12-digit Aadhar number"
          />
          {!isAadharValid(form.aadhar_no) && form.aadhar_no.length > 0 && (
            <p className="text-sm text-destructive mt-1">Enter up to 12 digits only</p>
          )}
        </div>
        <div>
          <Label htmlFor="gender">Gender *</Label>
          <SmartSelect
            items={[
              { value: "MALE", label: "MALE" },
              { value: "FEMALE", label: "FEMALE" },
              { value: "OTHER", label: "OTHER" },
            ]}
            value={form.gender}
            onSelect={(value: string) => setForm({ ...form, gender: value })}
            placeholder="Select gender"
            radioLayout="horizontal"
          />
        </div>
        <div>
          <Label htmlFor="dob">Date of Birth</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="dob"
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !form.dob && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {form.dob ? (
                  format(new Date(form.dob), "PPP")
                ) : (
                  <span>Pick a date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={form.dob ? new Date(form.dob) : undefined}
                onSelect={(date) => {
                  if (date) {
                    setForm({
                      ...form,
                      dob: format(date, "yyyy-MM-dd"),
                    });
                  }
                }}
                captionLayout="dropdown"
                fromYear={1900}
                toYear={new Date().getFullYear()}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        <div className="md:col-span-2"></div>
      </div>
    </div>
  )
);

StudentInfoSection.displayName = "StudentInfoSection";

const ParentInfoSection = memo(
  ({
    form,
    setForm,
  }: {
    form: ReservationFormState;
    setForm: (next: ReservationFormState) => void;
  }) => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold border-b pb-2">
        Parent/Guardian Information
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="father_or_guardian_name">Father/Guardian Name</Label>
          <Input
            id="father_or_guardian_name"
            value={form.father_or_guardian_name}
            onChange={(e) =>
              setForm({
                ...form,
                father_or_guardian_name: e.target.value,
              })
            }
            placeholder="Enter father/guardian name"
          />
        </div>
        <div>
          <Label htmlFor="father_or_guardian_aadhar_no" className="inline-flex items-center">
            Father/Guardian Aadhar No
            <HelpTooltip content="12-digit Aadhar number of the father or legal guardian." />
          </Label>
          <Input
            id="father_or_guardian_aadhar_no"
            value={form.father_or_guardian_aadhar_no}
            maxLength={AADHAR_MAX_LENGTH}
            onChange={(e) =>
              setForm({
                ...form,
                father_or_guardian_aadhar_no: onlyDigits(e.target.value, AADHAR_MAX_LENGTH),
              })
            }
            placeholder="12-digit Aadhar number"
          />
          {!isAadharValid(form.father_or_guardian_aadhar_no) && form.father_or_guardian_aadhar_no.length > 0 && (
            <p className="text-sm text-destructive mt-1">Enter up to 12 digits only</p>
          )}
        </div>
        <div>
          <Label htmlFor="father_or_guardian_mobile" className="inline-flex items-center">
            Father/Guardian Mobile
            <HelpTooltip content="10-digit mobile number for communication and OTP." />
          </Label>
          <Input
            id="father_or_guardian_mobile"
            value={form.father_or_guardian_mobile}
            maxLength={MOBILE_LENGTH}
            onChange={(e) =>
              setForm({
                ...form,
                father_or_guardian_mobile: onlyDigits(e.target.value, MOBILE_LENGTH),
              })
            }
            placeholder="10-digit mobile number"
          />
          {!isMobileValid(form.father_or_guardian_mobile) && form.father_or_guardian_mobile.length > 0 && (
            <p className="text-sm text-destructive mt-1">Enter exactly 10 digits</p>
          )}
        </div>
        <div>
          <Label htmlFor="father_or_guardian_occupation">
            Father/Guardian Occupation
          </Label>
          <Input
            id="father_or_guardian_occupation"
            value={form.father_or_guardian_occupation}
            onChange={(e) =>
              setForm({
                ...form,
                father_or_guardian_occupation: e.target.value,
              })
            }
            placeholder="Enter occupation"
          />
        </div>
        <div>
          <Label htmlFor="mother_or_guardian_name">
            Mother/Guardian Name *
          </Label>
          <Input
            id="mother_or_guardian_name"
            value={form.mother_or_guardian_name}
            onChange={(e) =>
              setForm({
                ...form,
                mother_or_guardian_name: e.target.value,
              })
            }
            placeholder="Enter mother/guardian name"
          />
        </div>
        <div>
          <Label htmlFor="mother_or_guardian_aadhar_no" className="inline-flex items-center">
            Mother/Guardian Aadhar No *
            <HelpTooltip content="12-digit Aadhar number of the mother or legal guardian." />
          </Label>
          <Input
            id="mother_or_guardian_aadhar_no"
            value={form.mother_or_guardian_aadhar_no}
            maxLength={AADHAR_MAX_LENGTH}
            onChange={(e) =>
              setForm({
                ...form,
                mother_or_guardian_aadhar_no: onlyDigits(e.target.value, AADHAR_MAX_LENGTH),
              })
            }
            placeholder="12-digit Aadhar number"
          />
          {!isAadharValid(form.mother_or_guardian_aadhar_no) && form.mother_or_guardian_aadhar_no.length > 0 && (
            <p className="text-sm text-destructive mt-1">Enter up to 12 digits only</p>
          )}
        </div>
        <div>
          <Label htmlFor="mother_or_guardian_mobile" className="inline-flex items-center">
            Mother/Guardian Mobile *
            <HelpTooltip content="10-digit mobile number for communication." />
          </Label>
          <Input
            id="mother_or_guardian_mobile"
            value={form.mother_or_guardian_mobile}
            maxLength={MOBILE_LENGTH}
            onChange={(e) =>
              setForm({
                ...form,
                mother_or_guardian_mobile: onlyDigits(e.target.value, MOBILE_LENGTH),
              })
            }
            placeholder="10-digit mobile number"
          />
          {!isMobileValid(form.mother_or_guardian_mobile) && form.mother_or_guardian_mobile.length > 0 && (
            <p className="text-sm text-destructive mt-1">Enter exactly 10 digits</p>
          )}
        </div>
        <div>
          <Label htmlFor="mother_or_guardian_occupation">
            Mother/Guardian Occupation *
          </Label>
          <Input
            id="mother_or_guardian_occupation"
            value={form.mother_or_guardian_occupation}
            onChange={(e) =>
              setForm({
                ...form,
                mother_or_guardian_occupation: e.target.value,
              })
            }
            placeholder="Enter occupation"
          />
        </div>
      </div>
    </div>
  )
);

ParentInfoSection.displayName = "ParentInfoSection";

const ReservationFormComponent = ({
  form,
  setForm,
  classFee,
  transportFee,
  routes,
  classes,
  distanceSlabs,
  onClassChange,
  onDistanceSlabChange,
  onSave,
  isEdit = false,
  isLoadingClasses = false,
  isLoadingDistanceSlabs = false,
  isLoadingRoutes = false,
  onDropdownOpen,
}: ReservationFormProps) => {
  const hasInvalidAadharOrMobile = useMemo(
    () =>
      !isAadharValid(form.aadhar_no) ||
      !isAadharValid(form.father_or_guardian_aadhar_no) ||
      !isAadharValid(form.mother_or_guardian_aadhar_no) ||
      !isMobileValid(form.father_or_guardian_mobile) ||
      !isMobileValid(form.mother_or_guardian_mobile),
    [
      form.aadhar_no,
      form.father_or_guardian_aadhar_no,
      form.mother_or_guardian_aadhar_no,
      form.father_or_guardian_mobile,
      form.mother_or_guardian_mobile,
    ]
  );

  const isSaveDisabled = useMemo(() => {
    const applicationFee = Number(form.application_fee || 0);
    return (
      hasInvalidAadharOrMobile ||
      !form.student_name ||
      !form.class_name ||
      !form.application_fee ||
      applicationFee <= 0
    );
  }, [hasInvalidAadharOrMobile, form.student_name, form.class_name, form.application_fee]);

  // Confirmation dialog states
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false);
  const [showSaveAndPayConfirmation, setShowSaveAndPayConfirmation] =
    useState(false);
  const [showUpdateConfirmation, setShowUpdateConfirmation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Memoized handlers
  const handleSaveClick = useCallback(() => {
    setShowSaveConfirmation(true);
  }, []);

  const handleSaveAndPayClick = useCallback(() => {
    setShowSaveAndPayConfirmation(true);
  }, []);

  const handleConfirmSave = useCallback(async () => {
    setIsLoading(true);
    try {
      await onSave(false);
      setShowSaveConfirmation(false);
    } finally {
      setIsLoading(false);
    }
  }, [onSave]);

  const handleConfirmSaveAndPay = useCallback(async () => {
    setIsLoading(true);
    try {
      await onSave(true);
      setShowSaveAndPayConfirmation(false);
    } finally {
      setIsLoading(false);
    }
  }, [onSave]);

  const handleUpdateClick = useCallback(() => {
    setShowUpdateConfirmation(true);
  }, []);

  const handleConfirmUpdate = useCallback(async () => {
    setIsLoading(true);
    try {
      await onSave(false); // For update, we don't need payment option
      setShowUpdateConfirmation(false);
    } finally {
      setIsLoading(false);
    }
  }, [onSave]);

  const handleAutofill = useCallback(() => {
    setForm({
      student_name: "John Doe",
      aadhar_no: "123456789012",
      gender: "MALE",
      dob: "2010-05-15",
      father_or_guardian_name: "Robert Doe",
      father_or_guardian_aadhar_no: "987654321098",
      father_or_guardian_mobile: "9876543210",
      father_or_guardian_occupation: "Engineer",
      mother_or_guardian_name: "Jane Doe",
      mother_or_guardian_aadhar_no: "112233445566",
      mother_or_guardian_mobile: "9876543211",
      mother_or_guardian_occupation: "Teacher",
      siblings: [
        {
          name: "Alice Doe",
          class_name: "8th Grade",
          where: "Same School",
          gender: "FEMALE",
        },
      ],
      previous_class: "7th Grade",
      previous_school_details: "ABC Public School, City Center",
      present_address: "123 Main Street, Downtown Area, City - 123456",
      permanent_address: "123 Main Street, Downtown Area, City - 123456",
      application_fee: "500",
      class_name: classes.length > 0 ? classes[0].class_name : "",
      tuition_fee: "15000",
      book_fee: "3000",
      transport_required: true,
      preferred_transport_id: routes.length > 0 ? routes[0].id : "0",
      preferred_distance_slab_id:
        distanceSlabs.length > 0 ? distanceSlabs[0].slab_id.toString() : "0",
      pickup_point: "Near City Mall",
      transport_fee: "2000",
      status: "PENDING",
      request_type: "WALK_IN",
      referred_by: "",
      referred_by_name: "",
      remarks:
        "Student is interested in science subjects and extracurricular activities.",
      reservation_date: new Date().toISOString().split("T")[0],
    });

    // Trigger class change to populate fees
    if (classes.length > 0) {
      onClassChange(classes[0].class_id.toString());
    }

    // Trigger distance slab change to populate transport fee
    if (distanceSlabs.length > 0) {
      onDistanceSlabChange(distanceSlabs[0].slab_id.toString());
    }
  }, [
    setForm,
    classes,
    routes,
    distanceSlabs,
    onClassChange,
    onDistanceSlabChange,
  ]);

  const handleClearForm = useCallback(() => {
    setForm({
      ...initialFormState,
      reservation_date: new Date().toISOString().split("T")[0],
    });
  }, [setForm]);

  const addSibling = useCallback(() => {
    const next = [
      ...form.siblings,
      { name: "", class_name: "", where: "", gender: "MALE" },
    ];
    setForm({ ...form, siblings: next });
  }, [form.siblings, setForm]);

  const updateSibling = useCallback(
    (
      index: number,
      field: "name" | "class_name" | "where" | "gender",
      value: string
    ) => {
      const next = form.siblings.map((s, i) =>
        i === index ? { ...s, [field]: value } : s
      );
      setForm({ ...form, siblings: next });
    },
    [form.siblings, setForm]
  );

  const removeSibling = useCallback(
    (index: number) => {
      const next = form.siblings.filter((_, i) => i !== index);
      setForm({ ...form, siblings: next });
    },
    [form.siblings, setForm]
  );

  return (
    <>
      <div className="space-y-6 p-4">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-semibold">
              {isEdit ? "Edit Student Reservation" : "Student Reservation Form"}
            </h2>
            <p className="text-muted-foreground">
              {isEdit
                ? "Update the student reservation details below"
                : "Fill in all the required details for the new student reservation"}
            </p>
          </div>
          {!isEdit && (
            <div className="flex gap-2 ml-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearForm}
              >
                Clear Form
              </Button>
            </div>
          )}
        </div>
        <div className="space-y-8">
          {/* Student Information Section */}
          <StudentInfoSection form={form} setForm={setForm} />

          {/* Parent/Guardian Information Section */}
          <ParentInfoSection form={form} setForm={setForm} />

          {/* Siblings Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">
              Siblings Information
            </h3>
            <div className="space-y-3">
              {form.siblings.length === 0 && (
                <div className="text-sm text-slate-500">No siblings added.</div>
              )}
              <div className="space-y-2">
                {form.siblings.map((sibling, idx) => (
                  <SiblingRow
                    key={idx}
                    sibling={sibling}
                    index={idx}
                    onUpdate={updateSibling}
                    onRemove={removeSibling}
                  />
                ))}
              </div>
              <Button type="button" variant="outline" onClick={addSibling}>
                Add Sibling
              </Button>
            </div>
          </div>

          {/* Academic Information Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">
              Academic Information
            </h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground bg-blue-50/50 p-2 rounded-md border border-blue-100">
              <Info className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Note: Please select a class to view the applicable class and book fees as per school regulations.</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="previous_class">Previous Class</Label>
                <Input
                  id="previous_class"
                  value={form.previous_class}
                  onChange={(e) =>
                    setForm({ ...form, previous_class: e.target.value })
                  }
                  placeholder="e.g. 7th Grade"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="previous_school_details">
                  Previous School Details
                </Label>
                <Input
                  id="previous_school_details"
                  value={form.previous_school_details}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      previous_school_details: e.target.value,
                    })
                  }
                  placeholder="School name and location"
                />
              </div>
              <div>
                <Label htmlFor="class_name">Class Name *</Label>
                <SchoolClassDropdown
                  id="class_name"
                  value={
                    Number(form.preferred_class_id) > 0
                      ? Number(form.preferred_class_id)
                      : form.class_name
                        ? classes.find((c) => c.class_name === form.class_name)
                          ?.class_id || null
                        : null
                  }
                  onChange={(value) => {
                    if (value !== null) {
                      const selectedClass = classes.find(
                        (c) => c.class_id === value
                      );
                      // Store the class ID straight from the dropdown so it is never lost.
                      // setForm must run BEFORE onClassChange: onClassChange queues a
                      // functional update, and a later setForm(object) would overwrite it
                      // with stale state (this is how preferred_class_id used to get lost).
                      setForm({
                        ...form,
                        preferred_class_id: value.toString(),
                        ...(selectedClass
                          ? { class_name: selectedClass.class_name }
                          : {}),
                      });
                      // Updates fees (and class_name when the parent has the class list)
                      onClassChange(value.toString());
                    } else {
                      setForm({ ...form, class_name: "", preferred_class_id: "0" });
                      onClassChange("0");
                    }
                  }}
                  placeholder="Select class"
                />
              </div>
              <div>
                <Label htmlFor="tuition_fee" className="inline-flex items-center">
                  Tuition Fee
                  <HelpTooltip content="Annual or term-based fee for education services." />
                </Label>
                <Input
                  id="tuition_fee"
                  type="number"
                  value={form.tuition_fee || ""}
                  readOnly
                  placeholder="Select a class to auto-populate"
                />
              </div>
              <div>
                <Label htmlFor="book_fee" className="inline-flex items-center">
                  Book Fee
                  <HelpTooltip content="One-time fee for books and stationery materials." />
                </Label>
                <Input
                  id="book_fee"
                  type="number"
                  value={form.book_fee || ""}
                  readOnly
                  placeholder="Select a class to auto-populate"
                />
              </div>
            </div>
          </div>

          {/* Address Information Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">
              Address Information
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <Label htmlFor="present_address">Present Address *</Label>
                <Textarea
                  id="present_address"
                  value={form.present_address}
                  onChange={(e) =>
                    setForm({ ...form, present_address: e.target.value })
                  }
                  rows={3}
                  placeholder="Enter full present address"
                />
              </div>
              <div>
                <Label htmlFor="permanent_address">Permanent Address *</Label>
                <Textarea
                  id="permanent_address"
                  value={form.permanent_address}
                  onChange={(e) =>
                    setForm({ ...form, permanent_address: e.target.value })
                  }
                  rows={3}
                  placeholder="Enter full permanent address"
                />
              </div>
            </div>
          </div>

          {/* Transport Information Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">
              Transport Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="transport_required">Transport Required</Label>
                <SmartSelect
                  items={[
                    { value: "true", label: "Yes" },
                    { value: "false", label: "No" },
                  ]}
                  value={form.transport_required ? "true" : "false"}
                  onSelect={(value: string) =>
                    setForm({ ...form, transport_required: value === "true" })
                  }
                  placeholder="Select transport"
                  radioLayout="horizontal"
                />
              </div>
              {form.transport_required && (
                <>
                  <div>
                    <Label htmlFor="preferred_transport_id">
                      Transport Route
                    </Label>
                    <BusRouteDropdown
                      id="preferred_transport_id"
                      value={
                        form.preferred_transport_id &&
                          form.preferred_transport_id !== "0"
                          ? parseInt(form.preferred_transport_id, 10)
                          : null
                      }
                      onChange={(value) => {
                        setForm({
                          ...form,
                          preferred_transport_id:
                            value !== null ? value.toString() : "0",
                        });
                      }}
                      placeholder="Select transport route"
                    />
                  </div>
                  <div>
                    <Label htmlFor="preferred_distance_slab_id" className="inline-flex items-center">
                      Distance Slab
                      <HelpTooltip content="Select the distance range to calculate transport fees." />
                    </Label>
                    <DistanceSlabDropdown
                      id="preferred_distance_slab_id"
                      value={
                        form.preferred_distance_slab_id &&
                          form.preferred_distance_slab_id !== "0"
                          ? parseInt(form.preferred_distance_slab_id, 10)
                          : null
                      }
                      onChange={(value) => {
                        const valueStr =
                          value !== null ? value.toString() : "0";
                        setForm({
                          ...form,
                          preferred_distance_slab_id: valueStr,
                        });
                        onDistanceSlabChange(valueStr);
                      }}
                      placeholder="Select distance slab"
                    />
                  </div>
                  <div>
                    <Label htmlFor="pickup_point">Pickup Point</Label>
                    <Input
                      id="pickup_point"
                      value={form.pickup_point}
                      onChange={(e) =>
                        setForm({ ...form, pickup_point: e.target.value })
                      }
                      placeholder="Enter pickup point"
                    />
                  </div>
                  <div>
                    <Label htmlFor="transport_fee">Transport Fee</Label>
                    <Input
                      id="transport_fee"
                      type="number"
                      value={transportFee}
                      readOnly
                    />
                  </div>
                  <div></div>
                </>
              )}
            </div>
          </div>

          {/* Additional Information Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">
              Additional Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="request_type">Request Type</Label>
                <RadioGroup
                  id="request_type"
                  value={form.request_type}
                  onValueChange={(value) => {
                    setForm({
                      ...form,
                      request_type: value,
                      // Clear referred_by and referred_by_name when switching to WALK_IN
                      ...(value === "WALK_IN"
                        ? { referred_by: "", referred_by_name: "" }
                        : {}),
                    });
                  }}
                  className="flex gap-6 mt-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="WALK_IN" id="walk_in" />
                    <Label
                      htmlFor="walk_in"
                      className="font-normal cursor-pointer"
                    >
                      WALK_IN
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="REFERRAL" id="referral" />
                    <Label
                      htmlFor="referral"
                      className="font-normal cursor-pointer"
                    >
                      REFERRAL
                    </Label>
                  </div>
                </RadioGroup>
              </div>
              {form.request_type === "REFERRAL" ? (
                <>
                  <div>
                    <Label htmlFor="referred_by">Referred By</Label>
                    <EmployeeSelect
                      id="referred_by"
                      value={form.referred_by}
                      onValueChange={(value) => {
                        setForm({
                          ...form,
                          referred_by: value,
                          // Clear referred_by_name when selecting an employee
                          referred_by_name: value ? "" : form.referred_by_name,
                        });
                      }}
                      placeholder="Select referring employee..."
                    />
                  </div>
                  {!form.referred_by ? (
                    <div>
                      <Label htmlFor="referred_by_name">
                        Referred By Name (Other)
                      </Label>
                      <Input
                        id="referred_by_name"
                        value={form.referred_by_name}
                        onChange={(e) =>
                          setForm({ ...form, referred_by_name: e.target.value })
                        }
                        placeholder="Enter referrer name if not an employee"
                      />
                    </div>
                  ) : null}
                </>
              ) : null}
              <div>
                <Label htmlFor="reservation_date">Reservation Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="reservation_date"
                      type="button"
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !form.reservation_date && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {form.reservation_date ? (
                        format(new Date(form.reservation_date), "PPP")
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={
                        form.reservation_date
                          ? new Date(form.reservation_date)
                          : undefined
                      }
                      onSelect={(date) => {
                        if (date) {
                          setForm({
                            ...form,
                            reservation_date: format(date, "yyyy-MM-dd"),
                          });
                        }
                      }}
                      captionLayout="dropdown"
                      fromYear={2020}
                      toYear={new Date().getFullYear() + 1}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="md:col-span-3">
                <Label htmlFor="remarks">Remarks</Label>
                <Textarea
                  id="remarks"
                  name="remarks"
                  value={form.remarks}
                  onChange={(e) =>
                    setForm({ ...form, remarks: e.target.value })
                  }
                  rows={2}
                  autoComplete="off"
                  placeholder="Any additional remarks"
                />
              </div>
            </div>
          </div>

          {/* Fee Information Section */}
          <div className="space-y-4 p-6 bg-slate-50/50 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-6">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Banknote className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Application Fee Information
                </h3>
                <p className="text-xs text-muted-foreground">
                  Specify the registration fee for this student reservation.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="application_fee" className="text-sm font-medium flex items-center gap-1">
                    Application Fee Amount <span className="text-red-500">*</span>
                    <HelpTooltip content="Non-refundable fee charged for processing the admission application." />
                  </Label>
                  <div className="relative group">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium group-focus-within:text-primary transition-colors">
                      ₹
                    </span>
                    <Input
                      id="application_fee"
                      type="number"
                      min="1"
                      value={form.application_fee}
                      onChange={(e) =>
                        setForm({ ...form, application_fee: e.target.value })
                      }
                      className={cn(
                        "pl-8 h-12 text-lg font-semibold transition-all focus:ring-2",
                        (!form.application_fee ||
                          Number(form.application_fee || 0) <= 0)
                          ? "border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:ring-primary/20"
                      )}
                      required
                      placeholder="0.00"
                    />
                  </div>
                  {(!form.application_fee ||
                    Number(form.application_fee || 0) <= 0) && (
                      <p className="text-xs text-red-500 font-medium flex items-center gap-1 mt-1">
                        <Info className="h-3 w-3" />
                        Fee must be greater than 0 to proceed
                      </p>
                    )}
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                    Quick Amounts
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {[500, 1000].map((amount) => (
                      <Button
                        key={amount}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setForm({ ...form, application_fee: amount.toString() })}
                        className={cn(
                          "flex-1 h-9 border-slate-200 hover:border-primary hover:bg-primary/5 transition-all",
                          form.application_fee === amount.toString() && "bg-primary/10 border-primary text-primary font-bold ring-1 ring-primary"
                        )}
                      >
                        {form.application_fee === amount.toString() && (
                          <Check className="h-3 w-3 mr-1" />
                        )}
                        ₹{amount}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-4 bg-white p-4 rounded-lg border border-slate-100">
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    <div className="w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center">
                      <Info className="w-3 h-3 text-blue-600" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-800">Why collect this fee?</p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      The application fee covers the administrative cost of processing student records,
                      conducting entrance assessments, and securing a temporary seat.
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-50">
                  <p className="text-[10px] text-slate-400 font-medium italic">
                    * This fee is typically handled separately from the main tuition fees.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Footer for New Reservation - Only show for new reservations, not edit mode */}
      {!isEdit && (
        <div className="sticky bottom-0 bg-background border-t p-4">
          <div className="flex justify-end gap-4">
            <Button
              onClick={handleSaveAndPayClick}
              disabled={isSaveDisabled}
              className="w-full"
            >
              <Save className="h-4 w-4 mr-2" />
              Save & Pay
            </Button>
          </div>
        </div>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={showSaveConfirmation}
        onOpenChange={setShowSaveConfirmation}
        title="Confirm Reservation Creation"
        description={`Are you sure you want to create a reservation for ${form.student_name}? This will save the reservation with PENDING status.`}
        confirmText="Create Reservation"
        cancelText="Cancel"
        onConfirm={handleConfirmSave}
        isLoading={isLoading}
        loadingText="Creating reservation..."
        disabled={isLoading}
      />

      <ConfirmDialog
        open={showSaveAndPayConfirmation}
        onOpenChange={setShowSaveAndPayConfirmation}
        title="Confirm Reservation & Payment"
        description={`Are you sure you want to create a reservation for ${form.student_name} and proceed with payment? This will save the reservation and show the payment receipt.`}
        confirmText="Create & Show Receipt"
        cancelText="Cancel"
        onConfirm={handleConfirmSaveAndPay}
        isLoading={isLoading}
        loadingText="Creating reservation..."
        disabled={isLoading}
      />

      <ConfirmDialog
        open={showUpdateConfirmation}
        onOpenChange={setShowUpdateConfirmation}
        title="Confirm Reservation Update"
        description={`Are you sure you want to update the reservation for ${form.student_name}? This will save all the changes made to the reservation.`}
        confirmText="Update Reservation"
        cancelText="Cancel"
        onConfirm={handleConfirmUpdate}
        isLoading={isLoading}
        loadingText="Updating reservation..."
        disabled={isLoading}
      />
    </>
  );
};

export const ReservationForm = ReservationFormComponent;
export default ReservationFormComponent;
