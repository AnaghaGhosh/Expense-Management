import React, { useState, useEffect, useMemo } from "react";
import { Form, Input, InputNumber, message, Modal, Select, Table, DatePicker, Alert } from "antd";
import { UnorderedListOutlined, AreaChartOutlined, EditOutlined, DeleteOutlined} from "@ant-design/icons";
import Layout from "./../components/Layout/Layout";
import axios from "axios";
import Spinner from "./../components/Spinner";
import moment from "moment";
import Analytics from "../components/Analytics";
import { downloadCSV, downloadPDF } from "../utils/reportExport";
import { computeAlerts, BUDGET_SCOPES } from "../utils/budgetAlerts";
const { RangePicker } = DatePicker;

const HomePage = () => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [allTransection, setAllTransection] = useState([]);
  const [frequency, setFrequency] = useState("7");
  const [selectedDate, setSelectedate] = useState([]);
  const [type, setType] = useState("all");
  const [viewData, setViewData] = useState("table");
  const [editable, setEditable] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [monthTransactions, setMonthTransactions] = useState([]);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [dismissedAlerts, setDismissedAlerts] = useState({});

  //table data
  const columns = [
    {
      title: "Date",
      dataIndex: "date",
      render: (text) => <span>{moment(text).format("YYYY-MM-DD")}</span>,
    },
    {
      title: "Amount",
      dataIndex: "amount",
    },
    {
      title: "Type",
      dataIndex: "type",
    },
    {
      title: "Category",
      dataIndex: "category",
    },
    {
      title: "Reference",
      dataIndex: "reference",
    },
    {
      title: "Actions",
      render: (text, record) => (
        <div className="flex items-center">
          <EditOutlined
            className="text-blue-400 cursor-pointer hover:text-blue-500"
            onClick={() => {
              setEditable(record);
              setShowModal(true);
            }}
          />
          <DeleteOutlined
            className="ml-4 text-red-400 cursor-pointer hover:text-red-500"
            onClick={() => {
              handleDelete(record);
            }}
          />
        </div>
      ),
    },
  ];

  //getall transactions
  const getAllTransactions = async (user) => {
    try {
      setLoading(true);
      const res = await axios.post("/transections/get-transection", {
        frequency,
        selectedDate,
        type,
      }, {
        headers: { "x-user-id": user._id },
      });
      setLoading(false);
      setAllTransection(res.data);
    } catch (error) {
      setLoading(false);
      console.log(error);
      message.error("Fetch Issue With Transaction");
    }
  };

  //useEffect Hook
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) {
      getAllTransactions(user);
      refreshBudgetsAndMonth(user);
    }
  }, [frequency, selectedDate, type]);

  // budgets + alerts data: the user's limits and this calendar month's
  // expenses (fetched independently of the table's frequency filter so
  // monthly budget alerts stay accurate)
  const getBudgets = async (user) => {
    try {
      const res = await axios.post(
        "/budgets/get-budgets",
        {},
        { headers: { "x-user-id": user._id } }
      );
      setBudgets(res.data.budgets || []);
    } catch (error) {
      console.log(error);
    }
  };

  const getMonthTransactions = async (user) => {
    try {
      const res = await axios.post(
        "/transections/get-transection",
        {
          frequency: "custom",
          selectedDate: [moment().startOf("month").toDate(), new Date()],
          type: "expense",
        },
        { headers: { "x-user-id": user._id } }
      );
      setMonthTransactions(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  const refreshBudgetsAndMonth = (user) => {
    getBudgets(user);
    getMonthTransactions(user);
  };

  const budgetAlerts = useMemo(
    () =>
      computeAlerts(monthTransactions, budgets).filter(
        (alert) => !dismissedAlerts[alert.scope]
      ),
    [monthTransactions, budgets, dismissedAlerts]
  );

  const budgetFormValues = useMemo(() => {
    const values = {};
    budgets.forEach((budget) => {
      values[budget.category] = budget.amount;
    });
    return values;
  }, [budgets]);

  const alertMessage = (alert) => {
    const label =
      alert.scope === "overall"
        ? "Overall monthly budget"
        : `${alert.scope.charAt(0).toUpperCase()}${alert.scope.slice(1)} budget`;
    return `${label}: ${alert.spent} of ${alert.limit} spent this month (${alert.percent}%)`;
  };

  // budget form handling: non-empty fields upsert a limit, a cleared
  // field deletes the existing limit
  const handleBudgetSubmit = async (values) => {
    const user = JSON.parse(localStorage.getItem("user"));
    try {
      setLoading(true);
      for (const scope of BUDGET_SCOPES) {
        const value = values[scope];
        if (value !== undefined && value !== null && value !== "") {
          await axios.post(
            "/budgets/set-budget",
            { category: scope, amount: value },
            { headers: { "x-user-id": user._id } }
          );
        } else if (budgets.some((budget) => budget.category === scope)) {
          await axios.post(
            "/budgets/delete-budget",
            { category: scope },
            { headers: { "x-user-id": user._id } }
          );
        }
      }
      setLoading(false);
      message.success("Budgets updated successfully");
      getBudgets(user);
      setShowBudgetModal(false);
    } catch (error) {
      setLoading(false);
      console.log(error);
      message.error("Failed to update budgets");
    }
  };

  //delete handler
  const handleDelete = async (record) => {
    try {
      setLoading(true);
      await axios.post("/transections/delete-transection", {
        transacationId: record._id,
      }, {
        headers: { "x-user-id": JSON.parse(localStorage.getItem("user"))._id },
      });
      setLoading(false);
      message.success("Transaction Deleted!");
      getAllTransactions(JSON.parse(localStorage.getItem("user")));
      getMonthTransactions(JSON.parse(localStorage.getItem("user")));
    } catch (error) {
      setLoading(false);
      console.log(error);
      message.error("Unable to delete");
    }
  };

  // form handling
  const handleSubmit = async (values) => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      setLoading(true);
      if (editable) {
        await axios.post("/transections/edit-transection", {
          payload: {
            ...values,
          },
          transacationId: editable._id,
        }, {
          headers: { "x-user-id": user._id },
        });
        setLoading(false);
        message.success("Transaction Updated Successfully");
        getAllTransactions(user);
        getMonthTransactions(user);
      } else {
        await axios.post("/transections/add-transection", {
          ...values,
        }, {
          headers: { "x-user-id": user._id },
        });
        setLoading(false);
        message.success("Transaction Added Successfully");
        getAllTransactions(user);
        getMonthTransactions(user);
      }
      setShowModal(false);
      setEditable(null);
    } catch (error) {
      setLoading(false);
      message.error("Failed to add transaction");
    }
  };

  const handleExportCSV = () => {
    try {
      downloadCSV(allTransection);
      message.success("CSV report downloaded");
    } catch (error) {
      console.log(error);
      message.error("Failed to generate CSV report");
    }
  };

  const handleExportPDF = () => {
    try {
      downloadPDF(allTransection);
      message.success("PDF report downloaded");
    } catch (error) {
      console.log(error);
      message.error("Failed to generate PDF report");
    }
  };

  return (
    <Layout>
      {loading && <Spinner />}
      {budgetAlerts.map((alert) => (
        <Alert
          key={alert.scope}
          className="mb-4"
          type={alert.level === "exceeded" ? "error" : "warning"}
          showIcon
          closable
          message={alertMessage(alert)}
          onClose={() =>
            setDismissedAlerts((prev) => ({ ...prev, [alert.scope]: true }))
          }
        />
      ))}
      <div className="bg-slate-200 p-4 rounded-lg shadow-md mb-6 ">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-2">
            <h6 className="text-gray-300 mb-2">Select Frequency</h6>
            <Select 
              value={frequency} 
              onChange={(values) => setFrequency(values)}
              className="w-full"
            >
              <Select.Option value="7">LAST 1 Week</Select.Option>
              <Select.Option value="30">LAST 1 Month</Select.Option>
              <Select.Option value="365">LAST 1 year</Select.Option>
              <Select.Option value="custom">Custom</Select.Option>
            </Select>
            {frequency === "custom" && (
              <div className="mt-2">
                <RangePicker
                  value={selectedDate}
                  onChange={(values) => setSelectedate(values)}
                  className="w-full"
                />
              </div>
            )}
          </div>
          <div className="p-2">
            <h6 className="text-gray-300 mb-2">Select Type</h6>
            <Select 
              value={type} 
              onChange={(values) => setType(values)}
              className="w-full"
            >
              <Select.Option value="all">ALL</Select.Option>
              <Select.Option value="income">INCOME</Select.Option>
              <Select.Option value="expense">EXPENSE</Select.Option>
            </Select>
          </div>
          <div className="p-2 flex items-center">
            <div className="flex space-x-4 items-center">
              <UnorderedListOutlined
                className={`text-2xl cursor-pointer ${
                  viewData === "table" ? "text-green-400" : "text-gray-400"
                }`}
                onClick={() => setViewData("table")}
              />
              <AreaChartOutlined
                className={`text-2xl cursor-pointer ${
                  viewData === "analytics" ? "text-green-400" : "text-gray-400"
                }`}
                onClick={() => setViewData("analytics")}
              />
            </div>
          </div>
          <div className="p-2 flex items-center justify-end">
            <div className="flex space-x-2">
              <button
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded transition-colors"
                onClick={() => setShowBudgetModal(true)}
              >
                Budgets
              </button>
              <button
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-4 py-2 rounded transition-colors"
                onClick={handleExportCSV}
                disabled={allTransection.length === 0}
              >
                Export CSV
              </button>
              <button
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-4 py-2 rounded transition-colors"
                onClick={handleExportPDF}
                disabled={allTransection.length === 0}
              >
                Export PDF
              </button>
              <button
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded transition-colors"
                onClick={() => setShowModal(true)}
              >
                Add New
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-200 rounded-lg shadow-lg p-4">
        {viewData === "table" ? (
          <Table 
            columns={columns} 
            dataSource={allTransection} 
            className="bg-slate-200"
            rowClassName="bg-slate-300 hover:bg-slate-500"
          />
        ) : (
          <Analytics allTransection={allTransection} />
        )}
      </div>

      <Modal
        title={editable ? "Edit Transaction" : "Add Transaction"}
        open={showModal}
        onCancel={() => setShowModal(false)}
        footer={false}
        className="dark-modal"
      >
        <Form
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={editable}
          className="text-gray-200"
        >
          <Form.Item label="Amount" name="amount">
            <Input type="text" />
          </Form.Item>
          <Form.Item label="Type" name="type">
            <Select>
              <Select.Option value="income">Income</Select.Option>
              <Select.Option value="expense">Expense</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label="Category" name="category">
            <Select>
              <Select.Option value="salary">Salary</Select.Option>
              <Select.Option value="tip">Tip</Select.Option>
              <Select.Option value="project">Project</Select.Option>
              <Select.Option value="food">Food</Select.Option>
              <Select.Option value="movie">Movie</Select.Option>
              <Select.Option value="bills">Bills</Select.Option>
              <Select.Option value="medical">Medical</Select.Option>
              <Select.Option value="fee">Fee</Select.Option>
              <Select.Option value="tax">TAX</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label="Date" name="date">
            <Input type="date" />
          </Form.Item>
          <Form.Item label="Reference" name="reference">
            <Input type="text" />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input type="text" />
          </Form.Item>
          <div className="flex justify-end">
            <button 
              type="submit" 
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded transition-colors"
            >
              SAVE
            </button>
          </div>
        </Form>
      </Modal>

      <Modal
        title="Monthly Budgets"
        open={showBudgetModal}
        onCancel={() => setShowBudgetModal(false)}
        footer={false}
        className="dark-modal"
      >
        <Form
          layout="vertical"
          onFinish={handleBudgetSubmit}
          initialValues={budgetFormValues}
          className="text-gray-200"
        >
          {BUDGET_SCOPES.map((scope) => (
            <Form.Item
              key={scope}
              label={
                scope === "overall"
                  ? "Overall monthly limit"
                  : `${scope.charAt(0).toUpperCase()}${scope.slice(1)} limit`
              }
              name={scope}
            >
              <InputNumber
                className="w-full"
                min={0}
                placeholder="No limit"
              />
            </Form.Item>
          ))}
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded transition-colors"
            >
              SAVE BUDGETS
            </button>
          </div>
        </Form>
      </Modal>
    </Layout>
  );
};

export default HomePage;