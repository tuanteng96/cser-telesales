import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Outlet, useLocation } from 'react-router-dom'
import telesalesApi from 'src/api/telesales.api'
import ReactBaseTableInfinite from 'src/components/Tables/ReactBaseTableInfinite'
import Sidebar from './components/Sidebar'
import EditableStatusCell from './components/EditableStatusCell'
import EditableNoteCell from './components/EditableNoteCell'
import PickerCareHistory from '../TelesalesDetail/PickerCareHistory'
import ModalCalendarIframe from '../TelesalesDetail/ModalCalendarIframe'
import { Overlay, OverlayTrigger, Popover } from 'react-bootstrap'
// import { AssetsHelpers } from 'src/helpers/AssetsHelpers'
import SelectStaffs from 'src/components/Selects/SelectStaffs'
import { TelesalesContext } from '../..'
import { useWindowSize } from 'src/hooks/useWindowSize'
import ReminderCalendar from './components/ReminderCalendar'
import clsx from 'clsx'
import PageHeader from 'src/components/Navbar/PageHeader'

import moment from 'moment'
import 'moment/locale/vi'
import { setFiltersTeles } from '../../TelesalesSlice'

moment.locale('vi')

function checkGG(fn) {
  if (
    window.GC &&
    window.GC.Spread &&
    window.GC.Spread.Excel &&
    window.GC.Spread.Excel.IO
  ) {
    fn()
  } else {
    setTimeout(() => {
      checkGG(fn)
    }, 50)
  }
}

const EditableCell = ({ rowData, container, showEditing, hideEditing }) => {
  const { teleAdv } = useSelector(({ auth }) => ({
    teleAdv: auth?.Info?.rightsSum?.teleAdv?.hasRight || false
  }))
  const [Editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)

  const [value, setValue] = useState(
    rowData?.TeleUser?.ID > 0
      ? { label: rowData?.TeleUser?.FullName, value: rowData?.TeleUser?.ID }
      : null
  )
  const target = useRef(null)

  useEffect(() => {
    setValue(
      rowData?.TeleUser?.ID > 0
        ? { label: rowData?.TeleUser?.FullName, value: rowData?.TeleUser?.ID }
        : null
    )
  }, [rowData?.TeleUser])

  const handleClick = () => {
    if (!teleAdv) return
    setEditing(true)
    showEditing()
  }

  const handleHide = () => {
    setEditing(false)
    hideEditing()
  }

  const onSubmit = options => {
    setLoading(true)
    const newData = {
      items: [
        {
          MemberID: rowData.ID,
          TeleUserID: options ? options.value : null
        }
      ]
    }
    telesalesApi
      .setUserIDTelesales(newData)
      .then(response => {
        setValue(options)
        setLoading(false)
      })
      .catch(error => console.log(error))
  }

  return (
    <div
      className="cursor-pointer h-100 d-flex align-items-center"
      ref={target}
      onClick={() => handleClick()}
    >
      {!Editing && (
        <>
          {value ? value.label : 'Chọn nhân viên'}
          {teleAdv && (
            <i className="fa-solid fa-user-pen pl-8px font-size-base text-muted"></i>
          )}
        </>
      )}
      {Editing && target && (
        <Overlay
          target={target.current}
          show={Editing}
          placement="right"
          //container={container}
          onHide={handleHide}
          rootClose
        >
          {({ placement, arrowProps, show: _show, popper, ...props }) => (
            <div
              {...props}
              style={{
                position: 'absolute',
                width: 220,
                ...props.style
              }}
            >
              <SelectStaffs
                isLoading={loading}
                className="select-control"
                //menuPosition="fixed"
                name="filter.tele_user_id"
                //menuIsOpen={true}
                onChange={otp => {
                  onSubmit(otp)
                }}
                value={value}
                isClearable={true}
                adv={true}
              />
            </div>
          )}
        </Overlay>
      )}
    </div>
  )
}

const columnsSort = window?.top?.GlobalConfig?.Admin?.kpiSortColumn || null

function TelesalesList(props) {
  const { User, teleAdv, CrStockID, filtersRedux } = useSelector(
    ({ auth, telesales }) => ({
      User: auth?.Info?.User,
      teleAdv: auth?.Info?.rightsSum?.teleAdv?.hasRight || false,
      CrStockID: auth?.Info?.CrStockID || '',
      filtersRedux: telesales.filters
    })
  )
  const [ListTelesales, setListTelesales] = useState([])
  const [loading, setLoading] = useState(false)
  const [PageCount, setPageCount] = useState(0)
  const [PageTotal, setPageTotal] = useState(0)
  const [IsEditing, setIsEditing] = useState(false)
  const [isModal, setIsModal] = useState(false)
  const [IsLoadingEx, setIsLoadingEx] = useState(false)
  const [active, setActive] = useState('')
  const [bookingMember, setBookingMember] = useState(null)

  const { onOpenSidebar } = useContext(TelesalesContext)
  const dispatch = useDispatch()

  const [filters, setFilters] = useState({
    filter: {
      tele_process: filtersRedux.tele_process || '', //Đang tiếp cận,Đặt lịch thành công
      tele_user_id: filtersRedux.tele_user_id
        ? filtersRedux.tele_user_id
        : !teleAdv
        ? {
            label: User.FullName,
            value: User.ID
          }
        : '',
      wishlist: filtersRedux.wishlist || '', // id,id san_pham
      birthDateFrom: filtersRedux.birthDateFrom || '', //31/12
      birthDateTo: filtersRedux.birthDateTo || '', //31/12
      bookDateFrom: filtersRedux.bookDateFrom || '', // dd/mm/yyyy
      bookDateTo: filtersRedux.bookDateTo || '', // dd/mm/yyyy
      last_used: filtersRedux.last_used || '',
      remains: filtersRedux.remains || '', //
      key: filtersRedux.key || '',
      emptyStaff: filtersRedux.emptyStaff || false,
      NotiFrom: filtersRedux.NotiFrom || '',
      NotiTo: filtersRedux.NotiTo || '',
      HasNoti: filtersRedux.HasNoti || false,
      StockID: filtersRedux.StockID || CrStockID,
      CreateFrom: filtersRedux.CreateFrom || '',
      CreateTo: filtersRedux.CreateTo || '',
      osCount: '',
      ServiceCardIDs: '',
      GroupsID: '',
      OrderFrom: filtersRedux.OrderFrom || '',
      OrderTo: filtersRedux.OrderTo || '',
      last_used_type: filtersRedux.last_used_type || false,
      bookStocks: filtersRedux.bookStocks || '',
      service_stock: filtersRedux.service_stock || '',
      service_rate: filtersRedux.service_rate || [],
      order_stock: filtersRedux.order_stock || '',
      ServiceUseFrom: '',
      ServiceUseTo: ''
    },
    pi: 1,
    ps: 20
  })

  const { width } = useWindowSize()
  const { pathname } = useLocation()

  useEffect(() => {
    return getListTelesales()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters])

  const getListTelesales = () => {
    const { pi, ps, refresh } = filters
    let cancelled = false
    setLoading(true)
    let tele_user_id_new = ''
    if (filters.filter.emptyStaff) {
      tele_user_id_new = 0
    } else {
      tele_user_id_new = filters.filter.tele_user_id
        ? filters.filter.tele_user_id.value
        : ''
    }
    let order_from_to = ''
    let service_from_to = ''

    if (filters.filter.OrderFrom && filters.filter.OrderTo) {
      order_from_to = `${moment(filters.filter.OrderFrom).format(
        'YYYY-MM-DD'
      )},${moment(filters.filter.OrderTo).format('YYYY-MM-DD')}`
    } else if (filters.filter.OrderFrom) {
      order_from_to = `${moment(filters.filter.OrderFrom).format(
        'YYYY-MM-DD'
      )},${moment(filters.filter.OrderFrom).format('YYYY-MM-DD')}`
    } else if (filters.filter.OrderTo) {
      order_from_to = `${moment(filters.filter.OrderTo).format(
        'YYYY-MM-DD'
      )},${moment(filters.filter.OrderTo).format('YYYY-MM-DD')}`
    }

    if (filters.filter.ServiceUseFrom && filters.filter.ServiceUseTo) {
      service_from_to = `${moment(filters.filter.ServiceUseFrom).format(
        'YYYY-MM-DD'
      )},${moment(filters.filter.ServiceUseTo).format('YYYY-MM-DD')}`
    } else if (filters.filter.ServiceUseFrom) {
      service_from_to = `${moment(filters.filter.ServiceUseFrom).format(
        'YYYY-MM-DD'
      )},${moment(filters.filter.ServiceUseFrom).format('YYYY-MM-DD')}`
    } else if (filters.filter.ServiceUseTo) {
      service_from_to = `${moment(filters.filter.ServiceUseTo).format(
        'YYYY-MM-DD'
      )},${moment(filters.filter.ServiceUseTo).format('YYYY-MM-DD')}`
    }

    const newFilter = {
      filter: {
        ...filters.filter,
        tele_user_id: tele_user_id_new,
        tele_process: filters.filter.tele_process
          ? filters.filter.tele_process.join(',')
          : '',
        wishlist: filters.filter.wishlist
          ? filters.filter.wishlist.map(wish => wish.value).join(',')
          : '',
        birthDateFrom: filters.filter.birthDateFrom
          ? moment(filters.filter.birthDateFrom).format('DD/MM')
          : '',
        birthDateTo: filters.filter.birthDateTo
          ? moment(filters.filter.birthDateTo).format('DD/MM')
          : '',
        bookDateFrom: filters.filter.bookDateFrom
          ? moment(filters.filter.bookDateFrom).format('DD/MM/YYYY')
          : '',
        bookDateTo: filters.filter.bookDateTo
          ? moment(filters.filter.bookDateTo).format('DD/MM/YYYY')
          : '',
        NotiFrom: filters.filter.NotiFrom
          ? moment(filters.filter.NotiFrom).format('DD/MM/YYYY')
          : '',
        NotiTo: filters.filter.NotiTo
          ? moment(filters.filter.NotiTo).format('DD/MM/YYYY')
          : '',
        CreateFrom: filters.filter.CreateFrom
          ? moment(filters.filter.CreateFrom).format('DD/MM/YYYY')
          : '',
        CreateTo: filters.filter.CreateTo
          ? moment(filters.filter.CreateTo).format('DD/MM/YYYY')
          : '',
        osCount: filters.filter.osCount ? filters.filter.osCount?.value : '',
        ServiceCardIDs: filters?.filter?.ServiceCardIDs
          ? filters?.filter?.ServiceCardIDs.map(x => x.value).toString()
          : '',
        GroupsID: filters?.filter?.GroupsID?.value || '',
        order_from_to,
        last_used_type: filters.filter.last_used_type ? 1 : '',
        bookStocks: filters?.filter?.bookStocks
          ? filters?.filter?.bookStocks.map(x => x.value).toString()
          : '',
        service_stock: filters?.filter?.service_stock
          ? filters?.filter?.service_stock.map(x => x.value).toString()
          : '',
        service_rate: filters.filter.service_rate.map(x => x.value).join(','),
        order_stock: filters?.filter?.order_stock
          ? filters?.filter?.order_stock.map(x => x.value).toString()
          : '',
        service_from_to
      },
      pi: refresh ? 1 : pi,
      ps
    }

    delete newFilter.filter.OrderFrom
    delete newFilter.filter.OrderTo
    delete newFilter.filter.ServiceUseFrom
    delete newFilter.filter.ServiceUseTo

    telesalesApi
      .getListMemberTelesales(newFilter)
      .then(async ({ data }) => {
        if (cancelled || data.error) return
        const total = data?.total || 0
        const pageCount = refresh ? Math.ceil(total / ps) : data?.pCount || 0
        let list = data?.data || []

        if (refresh && pi > 1) {
          // API ordering can change when the page size changes.
          const remainingPages = Math.max(0, Math.min(pi, pageCount) - 1)
          const pages = await Promise.all(
            Array.from({ length: remainingPages }, (_, index) =>
              telesalesApi.getListMemberTelesales({
                ...newFilter,
                pi: index + 2
              })
            )
          )
          if (cancelled || pages.some(page => page.data.error)) return
          list = list.concat(pages.flatMap(page => page.data.data || []))
        }

        if (!refresh && pi > 1) {
          setListTelesales(previous => [...previous, ...list])
        } else {
          setListTelesales(list)
        }
        setPageCount(pageCount)
        setPageTotal(total)
        refresh?.callback?.()
      })
      .catch(error => {
        if (!cancelled) console.log(error)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }

  const onRefresh = useCallback(callback => {
    setFilters(prevState => ({ ...prevState, refresh: { callback } }))
  }, [])

  const columns = useMemo(
    () => {
      let newColumns = [
        {
          key: 'index',
          title: 'STT',
          dataKey: 'index',
          cellRenderer: ({ rowIndex }) => rowIndex + 1,
          width: 60,
          sortable: false,
          align: 'center'
        },
        {
          key: 'FullName',
          title: 'Họ và tên',
          dataKey: 'FullName',
          cellRenderer: ({ rowData }) => (
            <div>
              <div className="fw-600 truncate-multi-line tw-mb-1">
                {rowData?.FullName}
              </div>
              <div className="gap-2 tw-flex">
                <div className="font-number">{rowData?.MobilePhone}</div>
                {rowData?.GroupNames && (
                  <div className="tw-items-center tw-text-[13px] tw-px-2 tw-rounded tw-text-[#187de4] tw-bg-[#e1f0ff]">
                    {rowData?.GroupNames}
                  </div>
                )}
              </div>
            </div>
          ),
          width: 250,
          sortable: false
        },
        {
          key: 'CreateDate',
          title: 'Ngày tạo / Cơ sở',
          dataKey: 'CreateDate',
          cellRenderer: ({ rowData }) => (
            <div>
              <div>{moment(rowData?.CreateDate).format('DD-MM-YYYY')}</div>
              <div className="tw-italic">{rowData?.ByStock?.Title}</div>
            </div>
          ),
          width: 180,
          sortable: false
        },
        {
          key: 'Staffs',
          title: 'Nhân viên phụ trách',
          dataKey: 'Staffs',
          width: 250,
          sortable: false,
          cellRenderer: ({ rowData, container }) => (
            <EditableCell
              rowData={rowData}
              container={container}
              hideEditing={() => setIsEditing(false)}
              showEditing={() => setIsEditing(true)}
            />
          )
        },
        {
          key: 'TeleTags',
          title: 'Trạng thái',
          dataKey: 'TeleTags',
          cellRenderer: ({ rowData }) => (
            <EditableStatusCell
              key={rowData.ID}
              rowData={rowData}
              onEditingChange={setIsEditing}
              onSaved={onRefresh}
            />
          ),
          width: 250,
          sortable: false
        },
        {
          key: 'TopTele',
          title: 'Liên hệ gần nhất',
          cellRenderer: ({ rowData }) => (
            <div className="tw-relative tw-w-full tw-h-full tw-flex tw-items-center">
              <div className="tw-absolute tw-top-1/2 -tw-translate-y-1/2 tw-right-0 tw-z-10">
                <PickerCareHistory
                  key={rowData.ID}
                  memberId={rowData.ID}
                  onEditingChange={setIsEditing}
                  onSaved={onRefresh}
                >
                  {({ open }) => (
                    <button
                      type="button"
                      className="btn btn-light-primary tw-flex tw-items-center tw-justify-center tw-w-6 tw-h-6 tw-p-0"
                      aria-label={`Thêm lịch sử chăm sóc cho ${
                        rowData.FullName || rowData.ID
                      }`}
                      title="Thêm lịch sử chăm sóc"
                      onClick={open}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="1.5"
                        stroke="currentColor"
                        className="tw-w-5 tw-h-5"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 4.5v15m7.5-7.5h-15"
                        />
                      </svg>
                    </button>
                  )}
                </PickerCareHistory>
              </div>
              {rowData.TopTele && rowData.TopTele.length > 0 ? (
                <OverlayTrigger
                  rootClose
                  trigger="click"
                  key="auto"
                  placement="auto"
                  overlay={
                    <Popover id={`contact-history-${rowData.ID}`}>
                      <Popover.Body className="p-0 overflow-auto max-h-300px">
                        {rowData.TopTele.map((item, index) => (
                          <div
                            className={clsx(
                              'p-15px',
                              rowData.TopTele.length - 1 !== index &&
                                'border-bottom'
                            )}
                            key={index}
                          >
                            {item.Content}
                            <div className="font-number mt-5px text-muted">
                              Ngày{' '}
                              {moment(item.CreateDate).format(
                                'DD-MM-YYYY HH:mm'
                              )}
                            </div>
                          </div>
                        ))}
                      </Popover.Body>
                    </Popover>
                  }
                >
                  <button
                    type="button"
                    className="btn p-0 h-100 w-100 text-start text-reset !tw-pr-8"
                    aria-label={`Xem lịch sử liên hệ của ${
                      rowData.FullName || rowData.ID
                    }`}
                  >
                    <span className="tw-block tw-line-clamp-2 tw-break-words">
                      {rowData.TopTele[0].Content}
                    </span>
                    <span className="tw-block">
                      {moment(rowData.TopTele[0].CreateDate).format(
                        'DD-MM-YYYY HH:mm'
                      )}
                    </span>
                    {/* {rowData?.Present?.lastOrder && (
                    <div className="tw-italic tw-text-[13px]">
                      Đơn hàng gần nhất ngày{' '}
                      {moment(rowData?.Present?.lastOrder, 'YYYY-MM-DD').format(
                        'DD/MM/YYYY'
                      )}
                    </div>
                  )} */}
                  </button>
                </OverlayTrigger>
              ) : (
                <>Chưa có liên hệ</>
              )}
            </div>
          ),
          dataKey: 'TopTele',
          width: 290,
          sortable: false
        },
        {
          key: 'TeleNote',
          title: 'Ghi chú',
          dataKey: 'TeleNote',
          cellRenderer: ({ rowData }) => (
            <EditableNoteCell
              key={rowData.ID}
              rowData={rowData}
              onEditingChange={setIsEditing}
              onSaved={onRefresh}
            />
          ),
          width: 353,
          sortable: false
        },
        {
          key: 'action',
          title: 'Thao tác',
          dataKey: 'action',
          cellRenderer: ({ rowData }) => (
            <div className="d-flex">
              {/* <a
                href={`tel:${rowData?.MobilePhone}`}
                className="p-0 shadow w-38px h-38px rounded-circle btn btn-success mx-4px position-relative"
              >
                <img
                  className="w-23px position-absolute top-7px right-7px"
                  src={AssetsHelpers.toAbsoluteUrl(
                    '/_assets/images/icon-call.png'
                  )}
                  alt=""
                />
              </a> */}
              <button
                type="button"
                className="p-0 shadow w-38px h-38px rounded-circle btn btn-success mx-4px d-flex align-items-center justify-content-center"
                title="Đặt lịch"
                aria-label={`Đặt lịch cho ${rowData.FullName || rowData.ID}`}
                onClick={() => setBookingMember(rowData)}
              >
                <i
                  className="fa-regular fa-calendar-plus"
                  aria-hidden="true"
                ></i>
              </button>
              <Link
                className="shadow w-38px h-38px rounded-circle d-flex align-items-center justify-content-center text-none btn btn-primary mx-4px"
                to={`${rowData.ID}/dich-vu`}
                state={{
                  from: pathname
                }}
                onClick={() => setActive(rowData.ID)}
              >
                <i className="fa-regular fa-arrow-right pt-2px"></i>
              </Link>
            </div>
          ),
          align: 'center',
          width: 130,
          sortable: false,
          frozen: width > 991 ? 'right' : false
        }
      ]
      if (columnsSort && columnsSort.length > 0) {
        newColumns = newColumns
          .map(clm => {
            let newClm = { ...clm }
            const indexSort = columnsSort.findIndex(x => x.key === clm.key)
            if (indexSort > -1) {
              newClm['order'] = columnsSort[indexSort]['order']
              newClm['isvisible'] = columnsSort[indexSort]['isvisible']
            }
            return newClm
          })
          .sort((a, b) => a.order - b.order)
          .filter(x => !x.isvisible)
      }
      return newColumns
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [width, onRefresh]
  )

  const handleEndReached = () => {
    if (!loading && ListTelesales.length < PageTotal) {
      setFilters(prevState => ({
        ...prevState,
        pi: prevState.pi + 1,
        refresh: null
      }))
    }
  }

  const onFilter = values => {
    dispatch(setFiltersTeles(values))
    setFilters(prevState => ({ ...prevState, ...values, pi: 1, refresh: null }))
  }

  // const onOpenModal = () => {
  //   setIsModal(true)
  // }

  const onHideModal = () => {
    setIsModal(false)
  }

  const ExportExcel = () => {
    setIsLoadingEx(true)
    checkGG(() => {
      let tele_user_id_new = ''
      if (filters.filter.emptyStaff) {
        tele_user_id_new = 0
      } else {
        tele_user_id_new = filters.filter.tele_user_id
          ? filters.filter.tele_user_id.value
          : ''
      }
      const newFilter = {
        filter: {
          ...filters.filter,
          tele_user_id: tele_user_id_new,
          tele_process: filters.filter.tele_process
            ? filters.filter.tele_process.join(',')
            : '',
          wishlist: filters.filter.wishlist
            ? filters.filter.wishlist.map(wish => wish.value).join(',')
            : '',
          birthDateFrom: filters.filter.birthDateFrom
            ? moment(filters.filter.birthDateFrom).format('DD/MM')
            : '',
          birthDateTo: filters.filter.birthDateTo
            ? moment(filters.filter.birthDateTo).format('DD/MM')
            : '',
          bookDateFrom: filters.filter.bookDateFrom
            ? moment(filters.filter.bookDateFrom).format('DD/MM/YYYY')
            : '',
          bookDateTo: filters.filter.bookDateTo
            ? moment(filters.filter.bookDateTo).format('DD/MM/YYYY')
            : '',
          NotiFrom: filters.filter.NotiFrom
            ? moment(filters.filter.NotiFrom).format('DD/MM/YYYY')
            : '',
          NotiTo: filters.filter.NotiTo
            ? moment(filters.filter.NotiTo).format('DD/MM/YYYY')
            : '',
          CreateFrom: filters.filter.CreateFrom
            ? moment(filters.filter.CreateFrom).format('DD/MM/YYYY')
            : '',
          CreateTo: filters.filter.CreateTo
            ? moment(filters.filter.CreateTo).format('DD/MM/YYYY')
            : '',
          osCount: filters.filter.osCount ? filters.filter.osCount?.value : '',
          ServiceCardIDs: filters?.filter?.ServiceCardIDs
            ? filters?.filter?.ServiceCardIDs.map(x => x.value).toString()
            : '',
          GroupsID: filters?.filter?.GroupsID?.value || ''
        },
        pi: 1,
        ps: PageTotal
      }

      telesalesApi.getListMemberTelesales(newFilter).then(({ data }) => {
        window?.EzsExportExcel &&
          window?.EzsExportExcel({
            Url: 'telesale',
            Data: {
              data: data,
              params: filters
            },
            hideLoading: () => setIsLoadingEx(false)
          })
      })
    })
  }

  return (
    <>
      <div className="d-flex h-100 telesales-list">
        <Sidebar filters={filters} loading={loading} onSubmit={onFilter} />
        <div className="telesales-list__content flex-fill px-15px px-lg-20px pb-15px pb-lg-20px d-flex flex-column">
          <PageHeader
            title="Danh sách khách hàng"
            total={PageTotal}
            onExport={ExportExcel}
            isExporting={IsLoadingEx}
            onOpenSidebar={onOpenSidebar}
            onRefresh={onRefresh}
          />
          <div className="flex-grow-1">
            <ReactBaseTableInfinite
              rowKey="ID"
              columns={columns}
              data={ListTelesales}
              loading={loading}
              pageCount={PageCount}
              onEndReachedThreshold={300}
              onEndReached={handleEndReached}
              rowHeight={80}
              onScroll={() => IsEditing && document.body.click()}
              //onPagesChange={onPagesChange}
              //rowRenderer={rowRenderer}
              rowClassName={({ rowData }) =>
                rowData?.ID === active && 'bg-active'
              }
            />
          </div>
        </div>
        <ReminderCalendar
          show={isModal}
          onHide={onHideModal}
          filters={filters}
        />
      </div>
      {bookingMember !== null && (
        <ModalCalendarIframe
          key={bookingMember.ID}
          show
          newBooking
          member={bookingMember}
          onHide={() => {
            setBookingMember(null)
            onRefresh()
          }}
        />
      )}
      <Outlet context={{ onRefresh }} />
    </>
  )
}

export default TelesalesList
