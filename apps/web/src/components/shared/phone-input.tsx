'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PHONE_COUNTRY_CODES, getPhoneCountryConfig, joinPhoneNumber, splitPhoneNumber } from '@/lib/phone';

type PhoneInputProps = {
  value?: string | null;
  onChange: (value: string) => void;
  onCountryCodeChange?: (countryCode: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  selectClassName?: string;
  inputClassName?: string;
  wrapperClassName?: string;
};

export function PhoneInput({
  value,
  onChange,
  onCountryCodeChange,
  placeholder = '98765 43210',
  disabled = false,
  required = false,
  selectClassName,
  inputClassName,
  wrapperClassName,
}: PhoneInputProps) {
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedCountry = getPhoneCountryConfig(countryCode);
  const selectedLabel = PHONE_COUNTRY_CODES.find((c) => c.code === countryCode);

  const filteredCodes = search.trim()
    ? PHONE_COUNTRY_CODES.filter((c) =>
        c.label.toLowerCase().includes(search.toLowerCase()) ||
        c.code.includes(search)
      )
    : PHONE_COUNTRY_CODES;

  const normalizeNumber = (nextValue: string, nextCountryCode = countryCode) => {
    const countryConfig = getPhoneCountryConfig(nextCountryCode);
    return nextValue.replace(/\D/g, '').slice(0, countryConfig.maxLength);
  };

  useEffect(() => {
    const parsed = splitPhoneNumber(value, countryCode);
    setCountryCode(parsed.countryCode);
    setPhoneNumber(normalizeNumber(parsed.number, parsed.countryCode));
  }, [value]);

  useEffect(() => {
    if (dropdownOpen) {
      setSearch('');
      setTimeout(() => searchRef.current?.focus(), 50);
    }
  }, [dropdownOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectCode = (code: string) => {
    const nextNumber = normalizeNumber(phoneNumber, code);
    setCountryCode(code);
    setPhoneNumber(nextNumber);
    setDropdownOpen(false);
    onCountryCodeChange?.(code);
    onChange(joinPhoneNumber(code, nextNumber));
  };

  return (
    <div className={cn('flex w-full gap-2', wrapperClassName)}>
      {/* Custom searchable country code dropdown */}
      <div ref={dropdownRef} className="relative shrink-0">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setDropdownOpen((o) => !o)}
          className={cn(
            'flex h-full min-h-[38px] w-32 items-center justify-between gap-1 rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400 disabled:opacity-60',
            dropdownOpen && 'border-navy-400',
            selectClassName
          )}
        >
          <span className="truncate">{selectedLabel?.code ?? countryCode}</span>
          <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform', dropdownOpen && 'rotate-180')} />
        </button>

        {dropdownOpen && (
          <div className="absolute left-0 top-full z-50 mt-1 w-64 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
            {/* Search input */}
            <div className="flex items-center gap-2 border-b border-gray-100 px-3 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-gray-400" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country..."
                className="w-full text-sm outline-none placeholder:text-gray-400"
              />
            </div>

            {/* Options list */}
            <ul className="max-h-52 overflow-y-auto py-1">
              {filteredCodes.length === 0 ? (
                <li className="px-3 py-2 text-sm text-gray-400">No results</li>
              ) : (
                filteredCodes.map((option) => (
                  <li key={option.code}>
                    <button
                      type="button"
                      onClick={() => selectCode(option.code)}
                      className={cn(
                        'w-full px-3 py-2 text-left text-sm transition-colors hover:bg-gray-50',
                        option.code === countryCode && 'bg-red-50 font-medium text-[#C41E3A]'
                      )}
                    >
                      {option.label}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>

      {/* Phone number input */}
      <input
        type="tel"
        value={phoneNumber}
        onChange={(event) => {
          const nextNumber = normalizeNumber(event.target.value);
          setPhoneNumber(nextNumber);
          onChange(joinPhoneNumber(countryCode, nextNumber));
        }}
        onKeyDown={(event) => {
          const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
          if (allowedKeys.includes(event.key) || event.ctrlKey || event.metaKey) return;
          if (!/^\d$/.test(event.key)) event.preventDefault();
        }}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={selectedCountry.maxLength}
        autoComplete="tel-national"
        className={cn(
          'min-w-0 flex-1 rounded-lg border border-surface-200 px-3 py-2 text-sm outline-none transition-colors focus:border-navy-400 disabled:opacity-60',
          inputClassName
        )}
      />
    </div>
  );
}
