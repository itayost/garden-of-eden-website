"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  userCreateSchema,
  type CreateUserInput,
} from "@/lib/validations/user-create";
import { createUserAction } from "@/lib/actions/admin-users";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";
import { BranchCheckboxGroup } from "@/features/branches/components/BranchCheckboxGroup";
import type { BranchOption } from "@/types/branches";

interface UserCreateFormProps {
  isAdmin?: boolean;
  branches: BranchOption[];
}

export function UserCreateForm({ isAdmin = true, branches }: UserCreateFormProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const form = useForm<CreateUserInput>({
    resolver: zodResolver(userCreateSchema),
    defaultValues: {
      full_name: "",
      phone: "",
      role: "trainee",
      branch_ids: [],
      guardian_phone: "",
    },
  });

  const onSubmit = async (data: CreateUserInput) => {
    setLoading(true);
    try {
      const result = await createUserAction(data);

      if (!("success" in result)) {
        if (result.fieldErrors) {
          // Set field-level errors
          Object.entries(result.fieldErrors).forEach(([field, errors]) => {
            form.setError(field as keyof CreateUserInput, {
              message: errors[0],
            });
          });
        }
        toast.error(result.error);
        return;
      }

      toast.success("המשתמש נוצר בהצלחה!");
      router.push("/admin/users");
      router.refresh();
    } catch (error) {
      console.error("Create user error:", error);
      toast.error("שגיאה ביצירת המשתמש");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Full Name */}
        <FormField
          control={form.control}
          name="full_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>שם מלא</FormLabel>
              <FormControl>
                <Input
                  placeholder="הזן שם מלא"
                  {...field}
                  disabled={loading}
                />
              </FormControl>
              <FormDescription>השם המלא של המשתמש</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Phone */}
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>טלפון</FormLabel>
              <FormControl>
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="0501234567"
                  dir="ltr"
                  className="text-right"
                  {...field}
                  disabled={loading}
                />
              </FormControl>
              <FormDescription>פורמט: 0501234567</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Parent phone: the weekly report and the plan reminders reach it */}
        {form.watch("role") === "trainee" && (
          <FormField
            control={form.control}
            name="guardian_phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>טלפון הורה</FormLabel>
                <FormControl>
                  <Input
                    type="tel"
                    inputMode="tel"
                    placeholder="0501234567"
                    dir="ltr"
                    className="text-right"
                    {...field}
                    value={field.value || ""}
                    disabled={loading}
                  />
                </FormControl>
                <FormDescription>לא חובה. אליו נשלחים הדוח השבועי ותזכורות המנוי.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Branches */}
        <FormField
          control={form.control}
          name="branch_ids"
          render={({ field }) => (
            <FormItem>
              <FormLabel>סניפים</FormLabel>
              <FormControl>
                <BranchCheckboxGroup
                  branches={branches}
                  value={field.value ?? []}
                  onChange={field.onChange}
                  disabled={loading}
                  idPrefix="create-branch"
                />
              </FormControl>
              <FormDescription>סניף אחד לפחות. מתאמן או מאמן בלי סניף אינו נראה לאיש מהצוות.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Role (admin only - trainers can only create trainees) */}
        {isAdmin && (
          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>תפקיד</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={loading}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="בחר תפקיד" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="trainee">מתאמן</SelectItem>
                    <SelectItem value="trainer">מאמן</SelectItem>
                    <SelectItem value="admin">מנהל</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>תפקיד המשתמש במערכת</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Submit */}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              יוצר משתמש...
            </>
          ) : (
            <>
              <UserPlus className="ml-2 h-4 w-4" />
              צור משתמש
            </>
          )}
        </Button>
      </form>
    </Form>
  );
}
